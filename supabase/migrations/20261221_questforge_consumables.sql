-- QuestForge: stackable consumables, atomic Gold purchase and HP recovery.
-- Run once with the project's authorized Supabase SQL Editor before deploying the UI.
-- Safe to run again with the same schema; does not reset existing player's inventory.
begin;

alter table public.player_stats
  add column if not exists consumables jsonb not null default '{}'::jsonb;

create or replace function public.questforge_buy_consumable(
  p_item_id text,
  p_quantity integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_gold bigint;
  v_inventory jsonb;
  v_count integer;
  v_raw_count text;
  v_price integer;
  v_cost integer;
begin
  if v_uid is null then raise exception 'QF_LOGIN_REQUIRED'; end if;
  -- Authoritative catalog: never trust a client-supplied price or healing amount.
  case p_item_id
    when 'minor-health-potion' then v_price := 15;
    else raise exception 'QF_UNKNOWN_ITEM';
  end case;
  if p_quantity is null or p_quantity < 1 or p_quantity > 99 then
    raise exception 'QF_INVALID_QUANTITY';
  end if;

  select ps.gold, coalesce(ps.consumables, '{}'::jsonb)
    into v_gold, v_inventory
    from public.player_stats as ps
    where ps.user_id = v_uid
    for update;
  if not found then raise exception 'QF_PLAYER_NOT_FOUND'; end if;
  if jsonb_typeof(v_inventory) <> 'object' then raise exception 'QF_BAD_INVENTORY'; end if;
  v_raw_count := coalesce(v_inventory ->> p_item_id, '0');
  if v_raw_count !~ '^[0-9]{1,3}$' then raise exception 'QF_BAD_INVENTORY'; end if;
  v_count := v_raw_count::integer;
  if v_count + p_quantity > 999 then raise exception 'QF_STACK_LIMIT'; end if;

  v_cost := v_price * p_quantity;
  if coalesce(v_gold, 0) < v_cost then raise exception 'QF_NOT_ENOUGH_GOLD'; end if;
  v_gold := v_gold - v_cost;
  v_inventory := jsonb_set(v_inventory, array[p_item_id], to_jsonb(v_count + p_quantity), true);

  update public.player_stats
    set gold = v_gold, consumables = v_inventory
    where user_id = v_uid;

  return jsonb_build_object('current_gold', v_gold, 'consumables', v_inventory);
end;
$$;

create or replace function public.questforge_use_consumable(
  p_item_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_hp integer;
  v_level integer;
  v_max_hp integer;
  v_heal integer;
  v_new_hp integer;
  v_inventory jsonb;
  v_raw_count text;
  v_count integer;
begin
  if v_uid is null then raise exception 'QF_LOGIN_REQUIRED'; end if;
  case p_item_id
    when 'minor-health-potion' then v_heal := 30;
    else raise exception 'QF_UNKNOWN_ITEM';
  end case;

  -- HP and inventory are updated together, under the player's row lock.
  select ps.hp, ps.player_level, coalesce(ps.consumables, '{}'::jsonb)
    into v_hp, v_level, v_inventory
    from public.player_stats as ps
    where ps.user_id = v_uid
    for update;
  if not found then raise exception 'QF_PLAYER_NOT_FOUND'; end if;
  if jsonb_typeof(v_inventory) <> 'object' then raise exception 'QF_BAD_INVENTORY'; end if;
  v_raw_count := coalesce(v_inventory ->> p_item_id, '0');
  if v_raw_count !~ '^[0-9]{1,3}$' then raise exception 'QF_BAD_INVENTORY'; end if;
  v_count := v_raw_count::integer;
  if v_count < 1 then raise exception 'QF_NO_POTION'; end if;

  -- Match the existing GameContext maximum-HP formula (20 HP per level after Lv.1).
  v_max_hp := 100 + (greatest(1, coalesce(v_level, 1)) - 1) * 20;
  if coalesce(v_hp, 0) <= 0 then raise exception 'QF_PLAYER_DEFEATED'; end if;
  if v_hp >= v_max_hp then raise exception 'QF_HP_FULL'; end if;

  v_new_hp := least(v_max_hp, v_hp + v_heal);
  v_inventory := jsonb_set(v_inventory, array[p_item_id], to_jsonb(v_count - 1), true);

  update public.player_stats
    set hp = v_new_hp, consumables = v_inventory
    where user_id = v_uid;

  return jsonb_build_object(
    'current_hp', v_new_hp,
    'max_hp', v_max_hp,
    'healed_hp', v_new_hp - v_hp,
    'consumables', v_inventory
  );
end;
$$;

-- Functions may only act on auth.uid(); never accept a target user ID.
revoke all on function public.questforge_buy_consumable(text, integer) from public, anon;
revoke all on function public.questforge_use_consumable(text) from public, anon;
grant execute on function public.questforge_buy_consumable(text, integer) to authenticated;
grant execute on function public.questforge_use_consumable(text) to authenticated;

commit;
