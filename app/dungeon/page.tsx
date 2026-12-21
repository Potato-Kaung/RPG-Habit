"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import CharacterSprite from "../components/CharacterSprite";
import {
  ArrowLeft,
  Shield,
  Swords,
  DoorOpen,
  Crown,
  Skull,
  RotateCcw,
  Heart,
} from "lucide-react";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import { supabase } from "@/lib/supabase";
import { MINOR_HEALTH_POTION, canUseHealthPotion, getConsumableCount } from "@/lib/consumables";

type Enemy = {
  id: string;
  name: string;
  japaneseName: string;
  title: string;
  japaneseTitle: string;
  image: string;
  hp: number;
  attack: number;
  gold: number;
  boss?: boolean;
};

type DungeonStatus = "active" | "defeated" | "completed";

type Battle = {
  enemy: Enemy;
  hp: number;
  enemyHp: number;
  defending: boolean;
  phase: "player" | "enemy";
  log: string[];
};

type DungeonRow = {
  run_id: string;
  stage_index: number;
  defeated_enemies: string[];
  dungeon_status: DungeonStatus;
  recovery_started_at: string | null;
  current_hp: number;
  max_hp: number;
  current_gold: number;
};

const ENEMIES: Enemy[] = [
  {
    id: "slime",
    name: "Cave Slime",
    japaneseName: "洞窟スライム",
    title: "The lurking ooze",
    japaneseTitle: "潜む粘体",
    image: "/images/monster/slim.png",
    hp: 42,
    attack: 23,
    gold: 38,
  },
  {
    id: "skeleton",
    name: "Lost Skeleton",
    japaneseName: "迷いの骸骨",
    title: "Bones of the forgotten",
    japaneseTitle: "忘れられた骨",
    image: "/images/monster/skeleton.png",
    hp: 58,
    attack: 32,
    gold: 50,
  },
  {
    id: "wolf",
    name: "Shadow Wolf",
    japaneseName: "影のオオカミ",
    title: "Hunter in the dark",
    japaneseTitle: "闇の狩人",
    image: "/images/monster/wolf.png",
    hp: 72,
    attack: 55,
    gold: 72,
  },
  {
    id: "knight",
    name: "Cursed Knight",
    japaneseName: "呪われた騎士",
    title: "The sealed guardian",
    japaneseTitle: "封印された守護者",
    image: "/images/monster/knight.png",
    hp: 150,
    attack: 58,
    gold: 130,
  },
  {
    id: "dragon",
    name: "Abyss Dragon",
    japaneseName: "深淵のドラゴン",
    title: "Lord of the dungeon",
    japaneseTitle: "ダンジョンの支配者",
    image: "/images/monster/dragon.png",
    hp: 280,
    attack: 14,
    gold: 250,
    boss: true,
  },
];

function getRpcRow<T>(data: T | T[] | null): T | null {
  if (Array.isArray(data)) return data[0] ?? null;
  return data;
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}


type PixelStageIconKind = "sword" | "lock" | "heart" | "crown" | "check";

type PixelStageIconProps = {
  kind: PixelStageIconKind;
};

const PIXEL_STAGE_ICON_SRC: Record<PixelStageIconKind, string> = {
  sword: "/images/dungeon/stage-icons/sword.png",
  lock: "/images/dungeon/stage-icons/lock.png",
  check: "/images/dungeon/stage-icons/check.png",
  heart: "/images/dungeon/stage-icons/heart.png",
  crown: "/images/dungeon/stage-icons/crown.png",
};

/** Detailed 16-bit emblems used by the dungeon room markers. */
function PixelStageIcon({ kind }: PixelStageIconProps) {
  return (
    <span className="relative block h-8 w-8 shrink-0 min-[420px]:h-9 min-[420px]:w-9 sm:h-12 sm:w-12" aria-hidden="true">
      <Image
        src={PIXEL_STAGE_ICON_SRC[kind]}
        alt=""
        fill
        unoptimized
        sizes="48px"
        draggable={false}
        className="pointer-events-none select-none object-contain [image-rendering:pixelated] drop-shadow-[0_3px_3px_rgba(0,0,0,.9)]"
      />
    </span>
  );
}

export default function DungeonPage() {
  const { player, equipped, loadPlayer, consumables, consumablesReady, useConsumable } = useGame();
  const { language } = useLanguage();
  const ja = language === "ja";

  const [cleared, setCleared] = useState<string[]>([]);
  const [stageIndex, setStageIndex] = useState(0);
  const [dungeonStatus, setDungeonStatus] = useState<DungeonStatus>("active");
  const [recoveryStartedAt, setRecoveryStartedAt] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const potionAction = useRef(false);
  const [now, setNow] = useState(Date.now());
  const [recoveryCheckStarted, setRecoveryCheckStarted] = useState(false);
  const [selectedEnemyIndex, setSelectedEnemyIndex] = useState(0);

  const loadDungeon = useCallback(async () => {
    const { data, error } = await supabase.rpc("dungeon_load_state");

    if (error) throw error;

    const row = getRpcRow(data as DungeonRow | DungeonRow[] | null);
    if (!row) throw new Error("Dungeon progress was not returned.");

    setCleared(Array.isArray(row.defeated_enemies) ? row.defeated_enemies : []);
    setStageIndex(Number(row.stage_index ?? 0));
    setDungeonStatus(row.dungeon_status);
    setRecoveryStartedAt(row.recovery_started_at ?? null);
    return row;
  }, []);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        await loadDungeon();
        await loadPlayer();
      } catch (error) {
        console.error("Failed to load dungeon:", error);
        if (active) {
          setNotice(
            ja
              ? "ダンジョンデータを読み込めません。ログイン状態とデータベース設定を確認してください。"
              : "Could not load dungeon data. Please check your login and database setup."
          );
        }
      } finally {
        if (active) setReady(true);
      }
    };

    void initialize();

    return () => {
      active = false;
    };
  }, [loadDungeon, loadPlayer, ja]);

  useEffect(() => {
    if (dungeonStatus !== "defeated" || !recoveryStartedAt) return;

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [dungeonStatus, recoveryStartedAt]);

  useEffect(() => {
    if (
      dungeonStatus !== "defeated" ||
      !recoveryStartedAt ||
      recoveryCheckStarted
    ) {
      return;
    }

    const recoveryEndsAt = new Date(recoveryStartedAt).getTime() + 60 * 60 * 1000;
    if (now < recoveryEndsAt) return;

    setRecoveryCheckStarted(true);

    const finishRecovery = async () => {
      try {
        await loadDungeon();
        await loadPlayer();
        setNotice(
          ja
            ? "HPが全回復しました。倒された敵から再開できます！"
            : "Your HP is fully restored. You can continue from the enemy that defeated you!"
        );
      } catch (error) {
        console.error("Failed to finish recovery:", error);
        setRecoveryCheckStarted(false);
      }
    };

    void finishRecovery();
  }, [
    dungeonStatus,
    recoveryStartedAt,
    recoveryCheckStarted,
    now,
    loadDungeon,
    loadPlayer,
    ja,
  ]);

  const nextIndex = useMemo(
    () => Math.max(0, Math.min(ENEMIES.length, stageIndex)),
    [stageIndex]
  );
  const allCleared = dungeonStatus === "completed" || cleared.length === ENEMIES.length;
  const selectedEnemy = ENEMIES[selectedEnemyIndex] ?? ENEMIES[nextIndex];

  useEffect(() => {
    if (nextIndex < ENEMIES.length) setSelectedEnemyIndex(nextIndex);
  }, [nextIndex]);

  const remainingMs = recoveryStartedAt
    ? Math.max(
        0,
        new Date(recoveryStartedAt).getTime() + 60 * 60 * 1000 - now
      )
    : 60 * 60 * 1000;

  const startBattle = (enemy: Enemy, index: number) => {
    if (
      busy ||
      battle ||
      dungeonStatus !== "active" ||
      player.hp <= 0 ||
      allCleared ||
      index !== nextIndex ||
      cleared.includes(enemy.id)
    ) {
      return;
    }

    setNotice("");
    setBattle({
      enemy,
      hp: player.hp,
      enemyHp: enemy.hp,
      defending: false,
      phase: "player",
      log: [
        ja
          ? `${enemy.japaneseName}が現れた！`
          : `${enemy.name} appeared!`,
      ],
    });
  };

  const attack = async () => {
    if (!battle || battle.hp <= 0 || battle.phase !== "player" || busy) return;

    const damage =
      16 +
      Math.min(18, Math.floor((player.level - 1) * 2)) +
      Math.floor(Math.random() * 9);
    const enemyHp = Math.max(0, battle.enemyHp - damage);
    const log = [
      ...battle.log,
      `${ja ? "あなたの攻撃！" : "You attack!"} -${damage} HP`,
    ];

    if (enemyHp > 0) {
      setBattle({ ...battle, enemyHp, phase: "enemy", log });
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.rpc(
        "dungeon_claim_enemy_victory",
        { p_enemy_id: battle.enemy.id }
      );

      if (error) throw error;

      const result = getRpcRow(
        data as
          | {
              gold_awarded: number;
              total_gold: number;
              next_stage: number;
              defeated_enemies: string[];
              dungeon_status: DungeonStatus;
            }
          | Array<{
              gold_awarded: number;
              total_gold: number;
              next_stage: number;
              defeated_enemies: string[];
              dungeon_status: DungeonStatus;
            }>
          | null
      );

      if (!result) throw new Error("Victory reward was not returned.");

      setCleared(result.defeated_enemies ?? [...cleared, battle.enemy.id]);
      setStageIndex(Number(result.next_stage));
      setDungeonStatus(result.dungeon_status);
      setBattle({
        ...battle,
        enemyHp: 0,
        phase: "player",
        log: [
          ...log,
          ja
            ? `${battle.enemy.japaneseName}を倒した！`
            : `${battle.enemy.name} was defeated!`,
          ja
            ? `${result.gold_awarded} Goldを獲得！`
            : `You earned ${result.gold_awarded} Gold!`,
        ],
      });
      setNotice(
        battle.enemy.boss
          ? ja
            ? `ボス撃破！ ${result.gold_awarded} Goldを獲得しました。`
            : `Boss defeated! You earned ${result.gold_awarded} Gold.`
          : ja
            ? `勝利！ ${result.gold_awarded} Goldを獲得しました。`
            : `Victory! You earned ${result.gold_awarded} Gold.`
      );

      await loadPlayer();
    } catch (error) {
      console.error("Failed to claim dungeon victory:", error);
      setNotice(
        ja
          ? "報酬を保存できませんでした。もう一度読み込んでください。"
          : "Could not save your victory reward. Please reload the dungeon."
      );
    } finally {
      setBusy(false);
    }
  };

  const defend = () => {
    if (!battle || battle.hp <= 0 || battle.phase !== "player" || busy) return;

    setBattle({
      ...battle,
      defending: true,
      phase: "enemy",
      log: [
        ...battle.log,
        ja ? "防御態勢を取った。" : "You brace for impact.",
      ],
    });
  };

  const potionCount = getConsumableCount(consumables, MINOR_HEALTH_POTION.id);
  const canDrinkPotion = Boolean(battle && dungeonStatus === "active" &&
    canUseHealthPotion({
      hp: battle.hp,
      maxHp: player.maxHp,
      enemyHp: battle.enemyHp,
      phase: battle.phase,
      quantity: potionCount,
      busy,
      ready: consumablesReady,
    }));

  // Potions are a free action: only the item is consumed, never the player turn.
  const drinkPotion = async () => {
    if (!canDrinkPotion || !battle || potionAction.current) return;
    potionAction.current = true;
    setBusy(true);
    setNotice("");
    try {
      const result = await useConsumable(MINOR_HEALTH_POTION.id);
      if (!result.ok) {
        setNotice(result.message);
        return;
      }
      setBattle((previous) => previous ? {
        ...previous,
        hp: result.hp,
        // Keep the current player phase; no enemy action is triggered.
        phase: "player",
        log: [...previous.log, result.message],
      } : previous);
    } catch (error) {
      console.error("Potion use failed:", error);
      setNotice(ja ? "ポーションを使用できませんでした。" : "Could not use potion.");
    } finally {
      potionAction.current = false;
      setBusy(false);
    }
  };

  const enemyTurnNow = async () => {
    if (
      !battle ||
      battle.hp <= 0 ||
      battle.enemyHp <= 0 ||
      battle.phase !== "enemy" ||
      busy
    ) {
      return;
    }

    const damage = Math.max(
      1,
      battle.enemy.attack -
        (battle.defending ? 12 : 0) +
        Math.floor(Math.random() * 5)
    );

    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("dungeon_take_damage", {
        p_damage: damage,
      });

      if (error) throw error;

      const result = getRpcRow(
        data as
          | { current_hp: number; dungeon_status: DungeonStatus }
          | Array<{ current_hp: number; dungeon_status: DungeonStatus }>
          | null
      );

      if (!result) throw new Error("Updated HP was not returned.");

      const remainingHp = Number(result.current_hp);
      setBattle({
        ...battle,
        hp: remainingHp,
        defending: false,
        phase: "player",
        log: [
          ...battle.log,
          `${ja ? "敵の攻撃！" : "Enemy attacks!"} -${damage} HP`,
        ],
      });

      await loadPlayer();

      if (remainingHp <= 0) {
        setDungeonStatus("defeated");
        setRecoveryStartedAt(null);
        setNotice(
          ja
            ? "力尽きてしまった…。待機して回復するか、ダンジョンを最初からやり直せます。"
            : "You were defeated. Wait to recover and continue here, or restart the dungeon with full HP."
        );
      }
    } catch (error) {
      console.error("Failed to save player damage:", error);
      setNotice(
        ja
          ? "HPを保存できませんでした。もう一度お試しください。"
          : "Could not save HP damage. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const leaveBattle = () => {
    if (battle?.hp === 0) return;
    setBattle(null);
    setNotice("");
  };

  const chooseWait = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("dungeon_choose_wait");
      if (error) throw error;

      setRecoveryStartedAt(data as string);
      setDungeonStatus("defeated");
      setBattle(null);
      setRecoveryCheckStarted(false);
      setNow(Date.now());
      setNotice(
        ja
          ? "回復を開始しました。HPが全回復すると、倒された敵から再開できます。"
          : "Recovery started. Once your HP is fully restored, you can resume from the enemy that defeated you."
      );
    } catch (error) {
      console.error("Failed to start recovery:", error);
      setNotice(
        ja
          ? "回復を開始できませんでした。"
          : "Could not start HP recovery."
      );
    } finally {
      setBusy(false);
    }
  };

  const restartDungeon = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("dungeon_restart");
      if (error) throw error;

      setBattle(null);
      setNotice(
        ja
          ? "ダンジョンを最初から再開します。HPは全回復しました。"
          : "Dungeon restarted from the beginning. Your HP is fully restored."
      );
      setRecoveryCheckStarted(false);
      await loadPlayer();
      await loadDungeon();
    } catch (error) {
      console.error("Failed to restart dungeon:", error);
      setNotice(
        ja
          ? "ダンジョンを再開できませんでした。"
          : "Could not restart the dungeon."
      );
    } finally {
      setBusy(false);
    }
  };

  const hpPercent = battle
    ? Math.max(0, Math.min(100, (battle.hp / player.maxHp) * 100))
    : Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const enemyPercent = battle
    ? Math.max(0, (battle.enemyHp / battle.enemy.hp) * 100)
    : 100;

  if (!ready) {
    return (
      <div className="py-20 text-center font-display text-xl">
        {ja ? "ダンジョンを読み込み中..." : "Loading dungeon..."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard"
            className="mb-3 inline-flex items-center gap-2 text-sm text-[#66727b] hover:text-ink"
          >
            <ArrowLeft size={16} />
            {ja ? "ダッシュボードへ戻る" : "Back to dashboard"}
          </Link>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            {ja ? "深淵のダンジョン" : "THE ABYSS DUNGEON"}
          </h1>
          <p className="mt-1 text-sm text-[#68747c]">
            {ja
              ? "5つの戦いを突破し、最奥のボスを倒そう。"
              : "Survive five encounters and defeat the final boss."}
          </p>
        </div>

        <div className="rounded-md border-2 border-[#b88b3b] bg-[#202b36] px-4 py-2 text-right text-white shadow-[4px_4px_0_#111923]">
          <div className="font-mono text-xs tracking-widest text-[#e7bd70]">
            {ja ? "冒険者" : "ADVENTURER"}
          </div>
          <div className="font-display text-lg">{player.playerName}</div>
          <div className="text-xs text-[#d5dce1]">
            LV {player.level} · {player.hp}/{player.maxHp} HP
          </div>
          <div className="text-xs text-[#e7bd70]">{player.gold} Gold</div>
          <div className="mt-1 flex items-center justify-end gap-1 text-xs text-[#b9dfbb]">
            <Image src={MINOR_HEALTH_POTION.image} alt="" width={22} height={22} unoptimized className="h-5 w-5 object-contain pixelated" />
            {ja ? "回復薬" : "Potions"} ×{potionCount}
          </div>
        </div>
      </div>

      {dungeonStatus === "defeated" && !battle && (
        <section className="space-y-4 border-2 border-[#a64e4e] bg-[#202b36] p-5 text-white shadow-[5px_5px_0_#c7c1b5]">
          <div className="text-center">
            <Skull className="mx-auto mb-2 text-[#e28b8b]" size={34} />
            <h2 className="font-display text-2xl text-[#f0b0a8]">
              {ja ? "あなたは敗北した" : "YOU HAVE BEEN DEFEATED"}
            </h2>
            <p className="mt-2 text-sm text-[#c5cdd2]">
              {ja
                ? "回復して同じ敵から再開するか、HPを全回復して最初から挑戦できます。"
                : "Wait to recover and continue from this enemy, or restore all HP and restart from the beginning."}
            </p>
          </div>

          {recoveryStartedAt ? (
            <div className="rounded border border-white/15 bg-black/25 p-4 text-center">
              <div className="mb-2 flex items-center justify-center gap-2 text-[#e8c477]">
                <Heart size={17} />
                <span className="font-mono text-xs tracking-widest">
                  {ja ? "HP回復中" : "HP RECOVERY"}
                </span>
              </div>
              <div className="font-mono text-3xl font-bold">
                {remainingMs === 0 ? "00:00" : formatRemaining(remainingMs)}
              </div>
              <p className="mt-2 text-xs text-[#aeb9c0]">
                {ja
                  ? "全回復までの残り時間"
                  : "Time remaining until your HP is fully restored"}
              </p>
            </div>
          ) : (
            <p className="text-center text-sm text-[#e8c477]">
              {ja
                ? "回復方法を選択してください。"
                : "Choose how you want to recover."}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              onClick={chooseWait}
              disabled={busy || !!recoveryStartedAt}
              className="border-2 border-[#7894a5] bg-[#40596b] px-4 py-3 font-display text-sm hover:bg-[#526f83] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {ja ? "待機して回復する" : "WAIT & RECOVER"}
            </button>
            <button
              onClick={restartDungeon}
              disabled={busy}
              className="border-2 border-[#e2b65f] bg-[#c28e35] px-4 py-3 font-display text-sm text-[#1d2730] shadow-[3px_3px_0_#805d2b] hover:bg-[#e0b65f] disabled:opacity-50"
            >
              <RotateCcw className="mr-2 inline" size={15} />
              {ja ? "全回復して最初から" : "FULL HEAL & RESTART"}
            </button>
          </div>
          <p className="text-center text-[11px] text-[#aeb9c0]">
            {ja
              ? "どちらを選んでもGoldは失いません。"
              : "You will not lose any Gold with either choice."}
          </p>
        </section>
      )}

      {battle ? (
        <section className="overflow-hidden border-4 border-[#53616b] bg-[#17212b] text-white shadow-[8px_8px_0_#c7c1b5]">
          <div className="flex items-center justify-between border-b-2 border-[#69747c] bg-[#273440] px-4 py-3">
            <span className="font-mono text-xs tracking-[0.2em] text-[#e8c477]">
              {battle.enemy.boss ? "FINAL ENCOUNTER" : "ENCOUNTER"}
            </span>
            <span className="font-mono text-xs text-[#c5cdd2]">
              {ja ? "戦闘中" : "TURN-BASED BATTLE"}
            </span>
          </div>

          <div
            className="relative flex min-h-[380px] flex-col items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat px-2 py-3 sm:min-h-[440px]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(0,0,0,0.18), rgba(0,0,0,0.18)), url('/images/background/background.jpg')",
            }}
          >
            <div className="absolute inset-x-0 bottom-10 h-8 border-y border-white/10 bg-black/20" />
            <div className="relative z-10 mt-20 grid w-full max-w-3xl grid-cols-2 items-end gap-2 sm:gap-8">
              <div className="min-w-0 text-center">
                <CharacterSprite equipped={equipped} alt={ja ? "あなたのキャラクター" : "Your character"} className="mx-auto w-full max-w-[250px] drop-shadow-[0_12px_8px_rgba(0,0,0,0.6)]" />
                <div className="mt-1 truncate font-display text-base font-bold sm:text-xl">{player.playerName}</div>
              </div>
              <div className="min-w-0 flex flex-col items-center text-center">
                <Image
                  src={battle.enemy.image}
                  alt={ja ? battle.enemy.japaneseName : battle.enemy.name}
                  width={256}
                  height={256}
                  className="mx-auto aspect-square h-auto w-full max-w-[280px] select-none object-contain drop-shadow-[0_12px_8px_rgba(0,0,0,0.6)]"
                />
                <div className="mt-1 font-display text-xl font-bold tracking-wide sm:text-2xl">
                  {ja ? battle.enemy.japaneseName : battle.enemy.name}
                </div>
                <div className="mt-1 text-xs tracking-widest text-[#c1cbd2]">
                  {ja ? battle.enemy.japaneseTitle : battle.enemy.title}
                </div>
              </div>
            </div>
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded border border-white/15 bg-black/35 px-3 py-2 text-xs">
              <Skull size={15} />
              {ja ? "戦闘" : "ENCOUNTER"}
            </div>
          </div>

          <div className="grid gap-4 border-t-2 border-[#69747c] bg-[#202b36] p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span>{ja ? "敵HP" : "ENEMY HP"}</span>
                <span className="font-mono">
                  {battle.enemyHp}/{battle.enemy.hp}
                </span>
              </div>
              <div className="h-3 border border-white/20 bg-black/50 p-[2px]">
                <div
                  className="h-full bg-[#bd4b4b] transition-all"
                  style={{ width: `${enemyPercent}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span>{ja ? "あなたのHP" : "YOUR HP"}</span>
                <span className="font-mono">
                  {battle.hp}/{player.maxHp}
                </span>
              </div>
              <div className="h-3 border border-white/20 bg-black/50 p-[2px]">
                <div
                  className="h-full bg-[#55a66c] transition-all"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/10 p-4 sm:grid-cols-[1fr_1fr]">
            <div
              className="min-h-28 border border-white/15 bg-black/25 p-3 font-mono text-xs leading-6 text-[#d9e0e4]"
              aria-live="polite"
            >
              <div className="mb-1 text-[10px] tracking-widest text-[#e8c477]">
                {ja ? "バトルログ" : "BATTLE LOG"}
              </div>
              {battle.log.slice(-4).map((line, index) => (
                <div key={`${line}-${index}`}>› {line}</div>
              ))}
              {battle.hp <= 0 && (
                <div className="mt-1 text-[#ef9b9b]">
                  {ja ? "敗北…" : "DEFEATED…"}
                </div>
              )}
              {battle.enemyHp <= 0 && (
                <div className="mt-1 text-[#f1ce82]">
                  {ja ? "勝利！" : "VICTORY!"}
                </div>
              )}
            </div>

            <div>
              <div className="mb-2 font-mono text-[10px] tracking-widest text-[#e8c477]">
                {ja ? "コマンド" : "COMMAND"}
              </div>

              {battle.enemyHp <= 0 ? (
                <button
                  onClick={leaveBattle}
                  disabled={busy}
                  className="w-full border-2 border-[#e2b65f] bg-[#c28e35] px-4 py-3 font-display text-sm text-[#1d2730] shadow-[3px_3px_0_#805d2b] hover:bg-[#e0b65f]"
                >
                  {ja ? "ダンジョンに戻る" : "RETURN TO DUNGEON"}
                </button>
              ) : battle.hp <= 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-[#ef9b9b]">
                    {ja ? "敗北しました。" : "You have been defeated."}
                  </p>
                  <button
                    onClick={() => {
                      setBattle(null);
                      setNotice("");
                    }}
                    className="w-full border-2 border-white/20 bg-[#364451] px-4 py-3 font-display text-sm hover:bg-[#465665]"
                  >
                    {ja ? "回復の選択へ" : "CHOOSE RECOVERY"}
                  </button>
                </div>
              ) : battle.phase === "enemy" ? (
                <button
                  onClick={enemyTurnNow}
                  disabled={busy}
                  className="w-full border-2 border-[#e2b65f] bg-[#c28e35] px-4 py-3 font-display text-sm text-[#1d2730] shadow-[3px_3px_0_#805d2b] hover:bg-[#e0b65f] disabled:opacity-50"
                >
                  {busy
                    ? ja
                      ? "保存中..."
                      : "SAVING..."
                    : ja
                      ? "敵のターンへ進む"
                      : "END TURN — ENEMY ACTS"}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={attack}
                    disabled={busy || battle.phase !== "player"}
                    className="flex items-center justify-center gap-2 border-2 border-[#b74d43] bg-[#873b36] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#482522] hover:bg-[#a84940] disabled:opacity-50"
                  >
                    <Swords size={16} />
                    {ja ? "攻撃" : "ATTACK"}
                  </button>
                  <button
                    onClick={defend}
                    disabled={busy || battle.phase !== "player"}
                    className="flex items-center justify-center gap-2 border-2 border-[#7894a5] bg-[#40596b] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#263743] hover:bg-[#526f83] disabled:opacity-50"
                  >
                    <Shield size={16} />
                    {ja ? "防御" : "DEFEND"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void drinkPotion()}
                    disabled={!canDrinkPotion}
                    title={!consumablesReady
                      ? (ja ? "アイテムデータ未設定" : "Item data is not ready")
                      : potionCount === 0
                        ? (ja ? "回復ポーションを所持していません" : "You have no healing potions")
                        : battle.hp >= player.maxHp
                          ? (ja ? "HPはすでに満タンです" : "HP is already full")
                          : (ja ? "HPを最大30回復。ターン消費なし。" : "Restore up to 30 HP. Does not consume your turn.")}
                    className="flex min-w-0 items-center justify-center gap-2 border-2 border-[#639d7c] bg-[#275c46] px-3 py-2 font-display text-xs text-white shadow-[3px_3px_0_#19392b] hover:bg-[#357756] disabled:cursor-not-allowed disabled:border-[#59635d] disabled:bg-[#303a34] disabled:text-[#9ba69e] disabled:opacity-70"
                  >
                    <Image
                      src={MINOR_HEALTH_POTION.image}
                      alt=""
                      width={32}
                      height={32}
                      unoptimized
                      className="h-8 w-8 shrink-0 object-contain pixelated"
                    />
                    <span className="min-w-0">
                      {ja ? "回復薬" : "POTION"} ×{potionCount}
                      <span className="block text-[10px] font-mono">+{MINOR_HEALTH_POTION.heal} HP</span>
                    </span>
                  </button>
                  <button
                    onClick={leaveBattle}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 border-2 border-[#8c9298] bg-[#4b535b] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#292f35] hover:bg-[#626c76]"
                  >
                    <DoorOpen size={16} />
                    {ja ? "逃げる" : "RUN"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="border-2 border-[#53616b] bg-[#202b36] p-4 text-white shadow-[5px_5px_0_#c7c1b5] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs tracking-[0.2em] text-[#e7bd70]">
                  DUNGEON PROGRESS
                </div>
                <div className="mt-1 font-display text-xl">
                  {cleared.length}/5{" "}
                  {ja ? "エリア制覇" : "ENCOUNTERS CLEARED"}
                </div>
              </div>
              <div
                className="flex items-center gap-1.5"
                aria-label={`${cleared.length} of 5 cleared`}
              >
                {ENEMIES.map((enemy) => (
                  <span
                    key={enemy.id}
                    className={`h-2.5 w-7 border border-white/20 ${
                      cleared.includes(enemy.id)
                        ? "bg-[#d4a84e]"
                        : "bg-[#111923]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5 overflow-hidden border-2 border-[#65717a] bg-[#111923] shadow-[inset_0_0_0_3px_#080d13]">
              <div className="flex flex-col gap-2 border-b-2 border-[#53616b] bg-[#293641] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-[0.18em] text-[#e7bd70] sm:text-[10px] sm:tracking-[0.22em]">
                    {ja ? "地下遺跡・探索フロア" : "THE SUNKEN RUINS"}
                  </div>
                  <div className="mt-1 break-words font-display text-base leading-tight text-white sm:text-lg">
                    {ja ? "第1地下層 — 忘却の回廊" : "B1F — THE FORGOTTEN HALLS"}
                  </div>
                </div>
                <div className="flex w-fit items-center gap-2 border border-[#8e784e] bg-[#17212b] px-2.5 py-1.5 text-left sm:block sm:px-3 sm:py-2 sm:text-right">
                  <div className="font-mono text-[8px] tracking-widest text-[#aeb9c0] sm:text-[9px]">{ja ? "探索率" : "EXPLORED"}</div>
                  <div className="font-mono text-sm font-bold text-[#e8c477]">{Math.round((cleared.length / ENEMIES.length) * 100)}%</div>
                </div>
              </div>

              <div className="relative isolate aspect-[3/2] overflow-hidden bg-[#0a111a] sm:aspect-[3/2]">
                <Image
                  src="/images/background/questforge-dungeon-map.png"
                  alt={ja ? "地下遺跡のドット絵マップ" : "Pixel-art map of the Sunken Ruins dungeon"}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 900px"
                  className="pointer-events-none select-none object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07101b]/55 via-transparent to-[#07101b]/35" />
                <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_70px_25px_rgba(3,8,14,.65)]" />

                <div className="absolute left-3 top-3 z-30 hidden items-center gap-2 border-2 border-[#8b7044] bg-[#101923]/95 px-3 py-2 shadow-[3px_3px_0_#080d13] sm:left-5 sm:top-5 sm:flex">
                  <span className="grid h-7 w-7 place-items-center border border-[#b48a4e] bg-[#503b29] text-[#f6d58f]">
                    <Skull size={15} />
                  </span>
                  <span>
                    <span className="block font-mono text-[9px] font-bold tracking-[0.18em] text-[#f0cb83] sm:text-[10px]">
                      {ja ? "探索マップ" : "EXPLORATION MAP"}
                    </span>
                    <span className="block font-display text-[11px] text-white sm:text-xs">
                      {ja ? "忘却の地下遺跡" : "THE SUNKEN RUINS"}
                    </span>
                  </span>
                </div>

                <div className="absolute right-3 top-3 z-30 hidden border-2 border-[#82734f] bg-[#101923]/90 px-2 py-1 text-right shadow-[2px_2px_0_#080d13] sm:right-5 sm:top-5 sm:block sm:px-3 sm:py-2">
                  <span className="block font-mono text-[8px] tracking-widest text-[#9eabb4] sm:text-[9px]">{ja ? "地下階層" : "DEPTH"}</span>
                  <span className="font-mono text-xs font-bold text-[#f0cb83] sm:text-sm">B1 — B5</span>
                </div>

                {ENEMIES.map((enemy, index) => {
                  const done = cleared.includes(enemy.id);
                  const current = index === nextIndex && dungeonStatus === "active";
                  const recoveryNode = index === nextIndex && dungeonStatus === "defeated";
                  const locked = !done && !current && !recoveryNode;
                  const selected = selectedEnemyIndex === index;
                  // These positions sit over the five illustrated chambers in the map artwork.
                  const positions = [
                    { x: 17, y: 78 }, // Entrance / lower-left
                    { x: 21, y: 22 }, // Ancient courtyard / upper-left
                    { x: 49, y: 43 }, // Crystal grotto / center
                    { x: 70, y: 72 }, // Knight sanctuary / lower-right
                    { x: 82, y: 19 }, // Dragon throne / upper-right
                  ];
                  const position = positions[index];
                  const markerTone = done
                    ? "border-[#e7d18b] bg-[radial-gradient(circle_at_50%_35%,#526f48,#1b3028_78%)] text-[#f8edc5] shadow-[inset_0_0_0_2px_#718e58,inset_0_0_18px_rgba(181,212,132,.2),0_0_18px_rgba(206,190,104,.55)]"
                    : current
                      ? "border-[#fff0b0] bg-[radial-gradient(circle_at_50%_35%,#a96d36,#3e261b_78%)] text-[#fff1bd] shadow-[inset_0_0_0_2px_#e9b85f,inset_0_0_18px_rgba(255,211,123,.22),0_0_0_4px_rgba(255,210,114,.22),0_0_26px_rgba(255,181,72,.95)]"
                      : recoveryNode
                        ? "border-[#ffd0bf] bg-[radial-gradient(circle_at_50%_35%,#a64c4b,#3b2029_78%)] text-white shadow-[inset_0_0_0_2px_#e08a77,inset_0_0_18px_rgba(255,150,133,.2),0_0_22px_rgba(215,91,74,.8)]"
                        : enemy.boss
                          ? "border-[#ed9a77] bg-[radial-gradient(circle_at_50%_35%,#863b3b,#241722_80%)] text-[#ffe0c6] shadow-[inset_0_0_0_2px_#a64d4b,inset_0_0_18px_rgba(228,85,54,.22),0_0_24px_rgba(202,65,49,.7)]"
                          : "border-[#879aa4] bg-[radial-gradient(circle_at_50%_35%,#435965,#17212b_80%)] text-[#bcc3bf] shadow-[inset_0_0_0_2px_#526c7c,0_4px_0_#101820,0_0_12px_rgba(15,23,35,.75)] opacity-95";

                  return (
                    <button
                      key={enemy.id}
                      type="button"
                      onClick={() => setSelectedEnemyIndex(index)}
                      disabled={busy}
                      aria-label={`${ja ? enemy.japaneseName : enemy.name}${done ? " — cleared" : current ? " — current" : recoveryNode ? " — defeated here" : " — locked"}`}
                      aria-pressed={selected}
                      className="group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center disabled:cursor-wait"
                      style={{ left: `${position.x}%`, top: `${position.y}%` }}
                    >
                      {current && (
                        <span className="mb-1 animate-pulse border border-[#ffe4a3] bg-[#542e1d]/95 px-2 py-0.5 font-mono text-[8px] font-bold tracking-widest text-[#ffe6a8] shadow-[0_2px_0_#160f0a] sm:text-[9px]">
                          {ja ? "現在地" : "YOU ARE HERE"}
                        </span>
                      )}
                      <span className={`relative grid h-10 w-10 place-items-center border-[3px] p-0 transition duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 min-[420px]:h-11 min-[420px]:w-11 sm:h-16 sm:w-16 ${markerTone} ${selected ? "ring-4 ring-[#fff0bd]/90 ring-offset-2 ring-offset-[#111b25]" : ""}`}>
                        <span className="pointer-events-none absolute inset-[3px] z-10 border border-white/20 shadow-[inset_0_0_8px_rgba(255,255,255,.08)]" />
                        {done ? (
                          <PixelStageIcon kind="check" />
                        ) : recoveryNode ? (
                          <PixelStageIcon kind="heart" />
                        ) : enemy.boss ? (
                          <PixelStageIcon kind="crown" />
                        ) : current ? (
                          <PixelStageIcon kind="sword" />
                        ) : (
                          <PixelStageIcon kind="lock" />
                        )}
                        <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center border-2 border-[#111923] bg-[#d9bd78] px-1 font-mono text-[9px] font-black text-[#241a11] shadow-[1px_1px_0_#080d13]">
                          {String(index + 1)}
                        </span>
                      </span>
                      <span className={`mt-1 max-w-[92px] truncate border-2 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wide shadow-[2px_2px_0_#080d13] sm:max-w-[112px] sm:px-2 sm:text-[9px] ${
                        selected
                          ? "border-[#f3d28e] bg-[#17212b]/95 text-[#ffe5a7]"
                          : done
                            ? "border-[#9dae81] bg-[#1f392d]/95 text-[#e8f0c9]"
                            : enemy.boss
                              ? "border-[#c96a5c] bg-[#341a21]/95 text-[#ffcfbd]"
                              : "border-[#858b89] bg-[#17212b]/95 text-[#e0ded0]"
                      }`}>
                        {enemy.boss ? "BOSS" : `ROOM 0${index + 1}`}
                      </span>
                    </button>
                  );
                })}

                <div className="absolute bottom-2 left-2 z-30 flex flex-wrap gap-2 sm:bottom-5 sm:left-5">
                  <span className="border border-[#9b8759] bg-[#111923]/90 px-2 py-1 font-mono text-[8px] tracking-wide text-[#f3d28e] shadow-[2px_2px_0_#080d13] sm:text-[9px]">
                    {cleared.length}/{ENEMIES.length} {ja ? "制圧済み" : "ROOMS CLEARED"}
                  </span>
                  <span className="hidden border border-white/20 bg-[#111923]/85 px-2 py-1 font-mono text-[8px] text-[#d6ddd9] shadow-[2px_2px_0_#080d13] sm:inline-block sm:text-[9px]">
                    {ja ? "選択して詳細を表示" : "SELECT A ROOM FOR DETAILS"}
                  </span>
                </div>

                <div className="pointer-events-none absolute bottom-2 right-2 z-30 border border-[#9b8759] bg-[#111923]/90 px-2 py-1 font-mono text-[8px] font-bold text-[#f3d28e] shadow-[2px_2px_0_#080d13] sm:bottom-5 sm:right-5 sm:px-3 sm:py-2 sm:text-[10px]">
                  N ↑
                </div>
              </div>

              <div className="grid gap-4 border-t-2 border-[#8c754b] bg-[linear-gradient(135deg,#293641,#17222c_55%,#202a32)] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="relative grid h-[76px] w-[76px] shrink-0 place-items-center border-2 border-[#9d804d] bg-[radial-gradient(circle,#4b4c42,#18222a_72%)] shadow-[inset_0_0_0_3px_#111923,3px_3px_0_#080d13] sm:h-[92px] sm:w-[92px]">
                    <Image
                      src={selectedEnemy.image}
                      alt={ja ? selectedEnemy.japaneseName : selectedEnemy.name}
                      width={96}
                      height={96}
                      className="h-[68px] w-[68px] object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,.8)] sm:h-[82px] sm:w-[82px]"
                    />
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 border border-[#9d804d] bg-[#111923] px-2 py-0.5 font-mono text-[8px] text-[#e9c982]">
                      {selectedEnemy.boss ? "BOSS" : `ROOM 0${selectedEnemyIndex + 1}`}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#e7bd70] sm:text-[10px]">
                        {selectedEnemy.boss ? "FINAL BOSS" : `ENCOUNTER 0${selectedEnemyIndex + 1}`}
                      </span>
                      {cleared.includes(selectedEnemy.id) && (
                        <span className="border border-[#8fa77a] bg-[#354b39] px-2 py-0.5 text-[8px] text-[#d9edc7]">{ja ? "撃破済み" : "CLEARED"}</span>
                      )}
                      {selectedEnemyIndex > nextIndex && !cleared.includes(selectedEnemy.id) && (
                        <span className="border border-[#65717a] bg-[#303a43] px-2 py-0.5 text-[8px] text-[#b9c2c8]">{ja ? "未解放" : "LOCKED"}</span>
                      )}
                      {selectedEnemyIndex === nextIndex && dungeonStatus === "defeated" && (
                        <span className="border border-[#c77d6e] bg-[#4a292e] px-2 py-0.5 text-[8px] text-[#ffc6b5]">{ja ? "再挑戦待ち" : "AWAITING RECOVERY"}</span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate font-display text-lg font-bold text-white sm:text-xl">
                      {ja ? selectedEnemy.japaneseName : selectedEnemy.name}
                    </h3>
                    <p className="mt-0.5 truncate text-[11px] text-[#aeb9c0] sm:text-xs">
                      {ja ? selectedEnemy.japaneseTitle : selectedEnemy.title}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[9px] sm:gap-2 sm:text-[10px]">
                      <span className="border border-[#8a6260] bg-[#432f33] px-2 py-1 text-[#f0b7a9]">♥ HP {selectedEnemy.hp}</span>
                      <span className="border border-[#61758a] bg-[#273b4b] px-2 py-1 text-[#b7d5e8]">⚔ ATK {selectedEnemy.attack}</span>
                      <span className="border border-[#927b4c] bg-[#463c2b] px-2 py-1 text-[#f1d18b]">◆ {selectedEnemy.gold} G</span>
                    </div>
                  </div>
                </div>
                {selectedEnemyIndex === nextIndex && dungeonStatus === "active" && !allCleared ? (
                  <button
                    type="button"
                    onClick={() => startBattle(selectedEnemy, selectedEnemyIndex)}
                    disabled={busy || player.hp <= 0}
                    className="w-full border-2 border-[#f0d28c] bg-[linear-gradient(180deg,#e5b95e,#a86d2e)] px-5 py-3 font-display text-sm font-bold tracking-wide text-[#241a11] shadow-[0_4px_0_#69441f,0_7px_14px_rgba(0,0,0,.3)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_#69441f] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[170px]"
                  >
                    <Swords className="mr-2 inline" size={16} />
                    {ja ? "この部屋に入る" : "ENTER ROOM"}
                  </button>
                ) : (
                  <div className="border-2 border-[#53616b] bg-[#111923] px-4 py-3 text-center font-mono text-[10px] tracking-widest text-[#9eabb4] shadow-[inset_0_0_0_2px_#0a1118]">
                    {cleared.includes(selectedEnemy.id) ? (ja ? "CLEAR" : "CLEARED") : selectedEnemyIndex === nextIndex && dungeonStatus === "defeated" ? (ja ? "回復が必要" : "RECOVERY REQUIRED") : (ja ? "封印中" : "SEALED")}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#aeb9c0]">
              <span>
                {allCleared
                  ? ja
                    ? "ダンジョン完全制覇！"
                    : "DUNGEON CONQUERED!"
                  : ja
                    ? "次の敵を選んで戦闘開始"
                    : "Select the glowing node to begin your next battle."}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#c9b17d]">
                <RotateCcw size={13} />
                {ja ? "進行状況は自動保存されます" : "Progress saves automatically"}
              </span>
            </div>
          </section>

          {allCleared && (
            <div className="border-2 border-[#b88b3b] bg-[#fff6df] p-5 text-center text-ink">
              <Crown className="mx-auto mb-2 text-[#b88b3b]" size={30} />
              <h2 className="font-display text-xl">
                {ja ? "ダンジョン制覇！" : "DUNGEON CONQUERED!"}
              </h2>
              <p className="mt-1 text-sm">
                {ja
                  ? "深淵のドラゴンを倒しました。おめでとう！"
                  : "You defeated the Abyss Dragon. Your legend grows!"}
              </p>
              <button
                onClick={restartDungeon}
                disabled={busy}
                className="mt-4 border-2 border-[#e2b65f] bg-[#c28e35] px-5 py-2 font-display text-sm text-[#1d2730] hover:bg-[#e0b65f] disabled:opacity-50"
              >
                {ja ? "もう一度挑戦" : "START A NEW RUN"}
              </button>
            </div>
          )}
        </>
      )}

      {notice && (
        <div
          role="status"
          className="border border-[#c5a35f] bg-[#fff6df] px-4 py-3 text-sm text-[#59451f]"
        >
          {notice}
        </div>
      )}

      {/* <div className="text-center text-[11px] text-[#7b858b]">
        {ja
          ? "HPとダンジョン進行状況はSupabaseに保存されます。通常モンスターの報酬はGoldのみです。"
          : "Player HP and dungeon progress are saved to Supabase. Normal dungeon enemies reward Gold only."}
      </div> */}
    </div>
  );
}
