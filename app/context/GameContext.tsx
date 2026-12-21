"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";
import { SHOP_ITEMS, getLocalizedGearName, type EquipmentSlot } from "@/lib/shopItems";
import { canEquipGear, getEquippedItemId } from "@/lib/equipmentVisuals";
import { useLanguage } from "./LanguageContext";
import {
  CONSUMABLE_ITEMS,
  consumableErrorMessage,
  isConsumableInventory,
  normalizeConsumables,
  type ConsumableInventory,
} from "@/lib/consumables";

const XP_PER_LEVEL = 100;
const HP_PER_LEVEL = 20;
const DEFAULT_GOLD_REWARD = 5;
const MAX_ACTIVE_QUESTS = 5;

export type AdventureTheme = "fantasy";

export interface Quest {
  id: number;
  title: string;
  xpReward: number;
  goldReward: number;
  completed: boolean;
}

export interface PlayerStats {
  playerName: string;
  level: number;
  hp: number;
  maxHp: number;
  xp: number;
  gold: number;
}

export type EquippedGear = Record<EquipmentSlot, string>;
export type EquipResult = { ok: boolean; message: string };
export type ConsumeResult =
  | { ok: true; message: string; hp: number; maxHp: number; healed: number }
  | { ok: false; message: string };

interface GameContextType {
  quests: Quest[];
  activeQuests: Quest[];
  completedQuests: Quest[];
  player: PlayerStats;
  loading: boolean;
  theme: AdventureTheme;
  ownedItems: string[];
  consumables: ConsumableInventory;
  consumablesReady: boolean;
  buyConsumable: (itemId: string, quantity?: number) => Promise<EquipResult>;
  useConsumable: (itemId: string) => Promise<ConsumeResult>;
  interests: string[];
  saveInterests: (interests: string[]) => Promise<void>;
  equipped: EquippedGear;
  toggleQuest: (questId: number) => Promise<void>;
  addQuest: (
    title: string,
    xpReward?: number,
    goldReward?: number
  ) => Promise<void>;
  loadPlayer: () => Promise<void>;
  updateTheme: (theme: AdventureTheme) => Promise<void>;
  buyItem: (itemId: string) => Promise<{ ok: boolean; message: string }>;
  equipItem: (itemId: string) => Promise<EquipResult>;
  equipSlot: (slot: EquipmentSlot, itemId: string) => Promise<EquipResult>;
}

const defaultPlayer: PlayerStats = {
  playerName: "Adventurer",
  level: 1,
  hp: 100,
  maxHp: 100,
  xp: 0,
  gold: 0,
};

const defaultEquipped: EquippedGear = {
  weapon: "default",
  shield: "default",
  accessory: "default",
  boots: "default",
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const { language, t } = useLanguage();
  const [quests, setQuests] = useState<Quest[]>([]);
  const [player, setPlayer] = useState<PlayerStats>(defaultPlayer);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<AdventureTheme>("fantasy");
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [consumables, setConsumables] = useState<ConsumableInventory>({});
  const [consumablesReady, setConsumablesReady] = useState(false);
  const consumableOperation = useRef(false);
  const [equipped, setEquipped] = useState<EquippedGear>(defaultEquipped);
  const [interests, setInterests] = useState<string[]>([]);

  // Separate active quests from completed quest history.
  const activeQuests = quests.filter((quest) => !quest.completed);
  const completedQuests = quests.filter((quest) => quest.completed);

  const saveInterests = async (newInterests: string[]) => {
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      throw new Error("Please log in first.");
    }

    const allowedInterests = [
      "Sports & Fitness",
      "Gaming",
      "Anime & Manga",
      "Learning & Study",
      "Creativity",
      "Reading & Knowledge",
      "Lifestyle & Habits",
      "Technology & Career",
    ];

    const validInterests = [...new Set(newInterests)].filter((interest) =>
      allowedInterests.includes(interest)
    );

    if (validInterests.length === 0) {
      throw new Error("Please select at least one interest.");
    }

    const { error } = await supabase
      .from("profiles")
      .update({ interests: validInterests })
      .eq("id", session.user.id);

    if (error) throw error;

    setInterests(validInterests);
  };

  // Load initial cached inventory from localStorage before Supabase resolves.
  useEffect(() => {
    try {
      const savedOwned = localStorage.getItem("rpg_habit_owned_items");
      const savedEquipped = localStorage.getItem("rpg_habit_equipped");
      if (savedOwned) setOwnedItems(JSON.parse(savedOwned));
      if (savedEquipped) setEquipped(JSON.parse(savedEquipped));
    } catch (error) {
      console.error("Failed to load local inventory:", error);
    }
  }, []);

  // Load the logged-in player's data including cloud inventory & equipped gear.
  const loadPlayer = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const user = session?.user;

      if (!user) {
        setPlayer(defaultPlayer);
        setQuests([]);
        setTheme("fantasy");
        setInterests([]);
        setOwnedItems([]);
        setEquipped(defaultEquipped);
        setConsumables({});
        setConsumablesReady(false);
        return;
      }

      const [
        { data: profile, error: profileError },
        { data: stats, error: statsError },
        { data: tasks, error: tasksError },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("username, theme, interests")
          .eq("id", user.id)
          .maybeSingle(),

        supabase
          .from("player_stats")
          .select("*")
          .eq("user_id", user.id)
          .single(),

        supabase
          .from("tasks")
          .select("id, title, xp_reward, gold_reward, completed")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

      if (profileError) throw profileError;
      if (statsError) throw statsError;
      if (tasksError) throw tasksError;

      const level = Math.max(1, stats.player_level ?? 1);
      const maxHp = 100 + (level - 1) * HP_PER_LEVEL;
      const currentHp = Math.max(0, Math.min(stats.hp ?? 100, maxHp));

      setPlayer({
        playerName:
          profile?.username || user.email?.split("@")[0] || "Adventurer",
        level,
        hp: currentHp,
        maxHp,
        xp: stats.xp ?? 0,
        gold: stats.gold ?? 0,
      });

      setTheme(profile?.theme === "fantasy" ? "fantasy" : "fantasy");
      setInterests(profile?.interests ?? []);

      // Cloud-only stackable inventory. Missing column indicates the migration is not applied.
      setConsumablesReady(isConsumableInventory(stats.consumables));
      setConsumables(normalizeConsumables(stats.consumables));

      // Sync cloud owned_items and equipped gear if columns exist on player_stats.
      if (Array.isArray(stats.owned_items)) {
        setOwnedItems(stats.owned_items);
        localStorage.setItem(
          "rpg_habit_owned_items",
          JSON.stringify(stats.owned_items)
        );
      }

      if (stats.equipped && typeof stats.equipped === "object") {
        const mergedEquipped: EquippedGear = {
          ...defaultEquipped,
          ...(stats.equipped as Partial<EquippedGear>),
        };
        setEquipped(mergedEquipped);
        localStorage.setItem(
          "rpg_habit_equipped",
          JSON.stringify(mergedEquipped)
        );
      }

      setQuests(
        (tasks ?? []).map((task) => ({
          id: task.id,
          title: task.title,
          xpReward: task.xp_reward,
          goldReward: task.gold_reward,
          completed: task.completed,
        }))
      );
    } catch (error) {
      console.error("Failed to load player data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload data when authentication state changes.
  useEffect(() => {
    let active = true;

    const refreshPlayer = () => {
      if (active) {
        void loadPlayer();
      }
    };

    refreshPlayer();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      Promise.resolve().then(() => {
        if (active) {
          void loadPlayer();
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadPlayer]);

  // Update and save the player's adventure theme.
  const updateTheme = async (newTheme: AdventureTheme) => {
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError) throw authError;

    if (!session?.user) {
      throw new Error("Please log in first.");
    }

    const { error } = await supabase
      .from("profiles")
      .update({ theme: newTheme })
      .eq("id", session.user.id);

    if (error) {
      console.error("Failed to update theme:", error);
      throw error;
    }

    setTheme(newTheme);
  };

  // Complete a quest and award its rewards.
  const toggleQuest = async (questId: number) => {
    const quest = quests.find((item) => item.id === questId);

    if (!quest || quest.completed) return;

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      console.error(authError ?? "Please log in first.");
      return;
    }

    const user = session.user;

    let newXp = player.xp + quest.xpReward;
    const newGold = player.gold + quest.goldReward;
    let newLevel = player.level;
    let levelsGained = 0;

    while (newXp >= XP_PER_LEVEL) {
      newXp -= XP_PER_LEVEL;
      newLevel += 1;
      levelsGained += 1;
    }

    const newMaxHp = 100 + (newLevel - 1) * HP_PER_LEVEL;
    const newHp =
      levelsGained > 0 ? newMaxHp : Math.min(player.hp, newMaxHp);

    const { data: updatedQuest, error: questError } = await supabase
      .from("tasks")
      .update({ completed: true })
      .eq("id", questId)
      .eq("user_id", user.id)
      .eq("completed", false)
      .select("id")
      .maybeSingle();

    if (questError) {
      console.error("Failed to update quest:", questError);
      return;
    }

    if (!updatedQuest) {
      await loadPlayer();
      return;
    }

    const { error: statsError } = await supabase
      .from("player_stats")
      .update({
        xp: newXp,
        hp: newHp,
        player_level: newLevel,
        gold: newGold,
      })
      .eq("user_id", user.id);

    if (statsError) {
      console.error("Failed to update player stats:", statsError);
      await loadPlayer();
      return;
    }

    setQuests((previous) =>
      previous.map((item) =>
        item.id === questId ? { ...item, completed: true } : item
      )
    );

    setPlayer((previous) => ({
      ...previous,
      xp: newXp,
      gold: newGold,
      level: newLevel,
      hp: newHp,
      maxHp: newMaxHp,
    }));
  };

  // Add a new quest, provided an active slot is available.
  const addQuest = async (
    title: string,
    requestedXpReward?: number,
    requestedGoldReward?: number
  ) => {
    const trimmedTitle = title.trim();

    if (!trimmedTitle) return;

    if (activeQuests.length >= MAX_ACTIVE_QUESTS) {
      console.warn("You can only have 5 active quests.");
      return;
    }

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      console.error(authError ?? "Please log in first.");
      return;
    }

    const user = session.user;

    const { count, error: countError } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("completed", false);

    if (countError) {
      console.error("Failed to check active quests:", countError);
      return;
    }

    if ((count ?? 0) >= MAX_ACTIVE_QUESTS) {
      await loadPlayer();
      console.warn("You can only have 5 active quests.");
      return;
    }

    const xpReward =
      requestedXpReward ?? Math.floor(Math.random() * 41) + 10;
    const goldReward = requestedGoldReward ?? DEFAULT_GOLD_REWARD;

    if (
      !Number.isInteger(xpReward) ||
      xpReward < 10 ||
      xpReward > 50 ||
      !Number.isInteger(goldReward) ||
      goldReward < 5 ||
      goldReward > 20
    ) {
      console.error("Invalid quest rewards.");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        title: trimmedTitle,
        xp_reward: xpReward,
        gold_reward: goldReward,
        completed: false,
      })
      .select("id, title, xp_reward, gold_reward, completed")
      .single();

    if (error) {
      console.error("Failed to add quest:", error);
      return;
    }

    setQuests((previous) => [
      ...previous,
      {
        id: data.id,
        title: data.title,
        xpReward: data.xp_reward,
        goldReward: data.gold_reward,
        completed: data.completed,
      },
    ]);
  };

  // Equip a free starter item or purchased item. Verify ownership using the
  // authenticated player's current cloud inventory before changing a slot.
  const equipSlot = async (slot: EquipmentSlot, itemId: string): Promise<EquipResult> => {
    const failed = language === "ja"
      ? "装備を保存できませんでした。もう一度お試しください。"
      : "Could not save equipment. Please try again.";
    const notOwned = language === "ja"
      ? "このアイテムは所持していません。"
      : "You do not own this item.";

    try {
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      if (authError || !session?.user) return { ok: false, message: t("shop.loginFirst") };

      const userId = session.user.id;
      const { data: stats, error: readError } = await supabase
        .from("player_stats")
        .select("owned_items, equipped")
        .eq("user_id", userId)
        .single();
      if (readError || !stats) {
        console.error("Could not load equipment before changing it:", readError);
        return { ok: false, message: failed };
      }

      const inventory: string[] = Array.isArray(stats.owned_items)
        ? stats.owned_items.filter((value: unknown): value is string => typeof value === "string")
        : [];
      if (!canEquipGear(slot, itemId, inventory)) {
        return { ok: false, message: notOwned };
      }

      // Build from the latest stored state so switching one slot preserves the others.
      const stored = stats.equipped && typeof stats.equipped === "object"
        ? stats.equipped as Partial<EquippedGear>
        : {};
      const updated: EquippedGear = {
        weapon: getEquippedItemId("weapon", stored.weapon),
        shield: getEquippedItemId("shield", stored.shield),
        accessory: getEquippedItemId("accessory", stored.accessory),
        boots: getEquippedItemId("boots", stored.boots),
        [slot]: itemId,
      };
      const { data: saved, error: writeError } = await supabase
        .from("player_stats")
        .update({ equipped: updated })
        .eq("user_id", userId)
        .select("equipped")
        .single();

      if (writeError || !saved) {
        console.error("Could not save equipment:", writeError);
        return { ok: false, message: failed };
      }

      // Update shared React state only after the database confirms the write.
      setEquipped(updated);
      setOwnedItems(inventory);
      try {
        localStorage.setItem("rpg_habit_equipped", JSON.stringify(updated));
        localStorage.setItem("rpg_habit_owned_items", JSON.stringify(inventory));
      } catch (cacheError) {
        console.warn("Could not update local equipment cache:", cacheError);
      }

      return {
        ok: true,
        message: t("shop.equippedItem", {
          name: getLocalizedGearName(slot, itemId, language),
        }),
      };
    } catch (error) {
      console.error("Equipment change failed:", error);
      return { ok: false, message: failed };
    }
  };

  // Keep the existing shop API working for purchased items.
  const equipItem = async (itemId: string): Promise<EquipResult> => {
    const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, message: t("shop.itemNotFound") };
    return equipSlot(item.slot, item.id);
  };

  // Purchase an item using Gold and sync gold, owned_items, and equipped to Supabase.
  const buyItem = async (
    itemId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return { ok: false, message: t("shop.itemNotFound") };
    }

    const localizedName = item.text[language].name;

    if (ownedItems.includes(item.id)) {
      return equipItem(item.id);
    }

    if (player.gold < item.price) {
      return {
        ok: false,
        message: t("shop.notEnoughDetails", {
          required: item.price,
          current: player.gold,
        }),
      };
    }

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      return { ok: false, message: t("shop.loginFirst") };
    }

    const newGold = player.gold - item.price;
    const nextOwned = [...ownedItems, item.id];
    const nextEquipped: EquippedGear = { ...equipped, [item.slot]: item.id };

    const { error: statsError } = await supabase
      .from("player_stats")
      .update({
        gold: newGold,
        owned_items: nextOwned,
        equipped: nextEquipped,
      })
      .eq("user_id", session.user.id);

    if (statsError) {
      console.error("Failed to purchase item:", statsError);
      return { ok: false, message: t("shop.purchaseFailed") };
    }

    setPlayer((prev) => ({ ...prev, gold: newGold }));
    setOwnedItems(nextOwned);
    setEquipped(nextEquipped);
    localStorage.setItem("rpg_habit_owned_items", JSON.stringify(nextOwned));
    localStorage.setItem("rpg_habit_equipped", JSON.stringify(nextEquipped));

    return {
      ok: true,
      message: t("shop.purchasedEquipped", {
        name: localizedName,
        price: item.price,
      }),
    };
  };

  // The database RPCs own purchase pricing and healing amounts. The client
  // only sends an item ID/quantity and displays the authoritative result.
  const buyConsumable = async (itemId: string, quantity = 1): Promise<EquipResult> => {
    const item = CONSUMABLE_ITEMS.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, message: t("shop.itemNotFound") };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return { ok: false, message: consumableErrorMessage("QF_INVALID_QUANTITY", language) };
    }
    if (!consumablesReady || consumableOperation.current) {
      return { ok: false, message: language === "ja" ? "アイテムデータの準備ができていません。" : "Item data is not ready. Please try again." };
    }
    consumableOperation.current = true;
    try {
      const { data, error } = await supabase.rpc("questforge_buy_consumable", {
        p_item_id: itemId,
        p_quantity: quantity,
      });
      if (error) throw error;
      if (!isConsumableInventory(data) || !isConsumableInventory(data.consumables) ||
          typeof data.current_gold !== "number" || !Number.isSafeInteger(data.current_gold) ||
          data.current_gold < 0) {
        throw new Error("Invalid consumable purchase result");
      }
      const gold = data.current_gold;
      setConsumables(normalizeConsumables(data.consumables));
      setPlayer((previous) => ({ ...previous, gold }));
      return {
        ok: true,
        message: language === "ja"
          ? `${item.text.ja.name}を${quantity}個購入しました！`
          : `Purchased ${quantity} × ${item.text.en.name}!`,
      };
    } catch (error) {
      console.error("Consumable purchase failed:", error);
      // Refresh after an uncertain response, without retrying the purchase.
      void loadPlayer();
      return { ok: false, message: consumableErrorMessage(error, language) };
    } finally {
      consumableOperation.current = false;
    }
  };

  const useConsumable = async (itemId: string): Promise<ConsumeResult> => {
    const item = CONSUMABLE_ITEMS.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, message: t("shop.itemNotFound") };
    if (!consumablesReady || consumableOperation.current) {
      return { ok: false, message: language === "ja" ? "アイテムデータの準備ができていません。" : "Item data is not ready. Please try again." };
    }
    consumableOperation.current = true;
    try {
      const { data, error } = await supabase.rpc("questforge_use_consumable", {
        p_item_id: itemId,
      });
      if (error) throw error;
      if (!isConsumableInventory(data) || !isConsumableInventory(data.consumables) ||
          typeof data.current_hp !== "number" || !Number.isSafeInteger(data.current_hp) ||
          typeof data.max_hp !== "number" || !Number.isSafeInteger(data.max_hp) ||
          typeof data.healed_hp !== "number" || !Number.isSafeInteger(data.healed_hp) ||
          data.current_hp <= 0 || data.current_hp > data.max_hp || data.healed_hp <= 0) {
        throw new Error("Invalid consumable use result");
      }
      const hp = data.current_hp;
      const maxHp = data.max_hp;
      const healed = data.healed_hp;
      setConsumables(normalizeConsumables(data.consumables));
      setPlayer((previous) => ({ ...previous, hp, maxHp }));
      return {
        ok: true,
        message: language === "ja"
          ? `${item.text.ja.name}を使用！ HPが${healed}回復した。`
          : `Used ${item.text.en.name}! Recovered ${healed} HP.`,
        hp,
        maxHp,
        healed,
      };
    } catch (error) {
      console.error("Consumable use failed:", error);
      return { ok: false, message: consumableErrorMessage(error, language) };
    } finally {
      consumableOperation.current = false;
    }
  };

  return (
    <GameContext.Provider
      value={{
        quests,
        activeQuests,
        completedQuests,
        player,
        loading,
        theme,
        ownedItems,
        consumables,
        consumablesReady,
        buyConsumable,
        useConsumable,
        equipped,
        toggleQuest,
        addQuest,
        loadPlayer,
        updateTheme,
        buyItem,
        equipItem,
        equipSlot,
        interests,
        saveInterests,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);

  if (!context) {
    throw new Error("useGame must be used inside GameProvider");
  }

  return context;
}