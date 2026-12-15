"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Shield, Swords, FlaskConical, DoorOpen, Crown, Skull, Check, Lock, RotateCcw } from "lucide-react";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";

type Enemy = {
  id: string;
  name: string;
  japaneseName: string;
  title: string;
  japaneseTitle: string;
  
  image: string;
  hp: number;
  attack: number;
  xp: number;
  gold: number;
  boss?: boolean;
};

type Progress = { cleared: string[] };
type Battle = { enemy: Enemy; hp: number; enemyHp: number; defending: boolean; potionUsed: boolean; phase: "player" | "enemy"; log: string[] };

const ENEMIES: Enemy[] = [
  { id: "slime", name: "Cave Slime", japaneseName: "洞窟スライム", title: "The lurking ooze", japaneseTitle: "潜む粘体",image: "/images/monster/slim.png", hp: 42, attack: 9, xp: 20, gold: 8 },
  { id: "skeleton", name: "Lost Skeleton", japaneseName: "迷いの骸骨", title: "Bones of the forgotten", japaneseTitle: "忘れられた骨",image: "/images/monster/skeleton.png", hp: 58, attack: 12, xp: 25, gold: 10 },
  { id: "wolf", name: "Shadow Wolf", japaneseName: "影のオオカミ", title: "Hunter in the dark", japaneseTitle: "闇の狩人", image: "/images/monster/wolf.png", hp: 72, attack: 15, xp: 30, gold: 12 },
  { id: "knight", name: "Cursed Knight", japaneseName: "呪われた騎士", title: "The sealed guardian", japaneseTitle: "封印された守護者",  image: "/images/monster/knight.png", hp: 90, attack: 18, xp: 40, gold: 16 },
  { id: "dragon", name: "Abyss Dragon", japaneseName: "深淵のドラゴン", title: "Lord of the dungeon", japaneseTitle: "ダンジョンの支配者", image: "/images/monster/dragon.png", hp: 180, attack: 24, xp: 100, gold: 50, boss: true },
];

const STORAGE_KEY = "questforge_dungeon_v1";

// Change one entry to resize only that monster. Keep Tailwind size classes here.
const ENEMY_IMAGE_SIZE: Record<string, string> = {
  slime: "h-66 w-66 sm:h-74 sm:w-74",
  skeleton: "h-66 w-66 sm:h-64 sm:w-64",
  wolf: "h-66 w-66 sm:h-64 sm:w-64",
  knight: "h-66 w-66 sm:h-84 sm:w-84",
  dragon: "h-68 w-68 sm:h-96 sm:w-96",
};

export default function DungeonPage() {
  const { player } = useGame();
  const { language } = useLanguage();
  const ja = language === "ja";
  const [cleared, setCleared] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Progress;
        if (Array.isArray(parsed.cleared)) setCleared(parsed.cleared.filter((id) => ENEMIES.some((enemy) => enemy.id === id)));
      }
    } catch (error) {
      console.error("Could not load dungeon progress:", error);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify({ cleared } satisfies Progress));
  }, [cleared, ready]);

  const nextIndex = useMemo(() => ENEMIES.findIndex((enemy) => !cleared.includes(enemy.id)), [cleared]);
  const allCleared = nextIndex === -1;
  const startBattle = (enemy: Enemy) => {
    if (battle || cleared.includes(enemy.id) || ENEMIES.findIndex((item) => item.id === enemy.id) !== nextIndex) return;
    setNotice("");
    setBattle({ enemy, hp: Math.max(1, player.hp), enemyHp: enemy.hp, defending: false, potionUsed: false, phase: "player", log: [ja ? `${enemy.japaneseName}が現れた！` : `${enemy.name} appeared!`] });
  };

  const enemyTurn = (current: Battle, playerHp: number, message: string, defending: boolean) => {
    const damage = Math.max(1, current.enemy.attack - (defending ? 12 : 0) + Math.floor(Math.random() * 5));
    const remainingHp = Math.max(0, playerHp - damage);
    setBattle({ ...current, hp: remainingHp, defending: false, phase: "player", log: [...current.log, ...(message ? [message] : []), `${ja ? "敵の攻撃！" : "Enemy attacks!"} -${damage} HP`] });
    if (remainingHp <= 0) setNotice(ja ? "力尽きてしまった…。再挑戦するにはダンジョンに戻ってください。" : "You were defeated. Return to the dungeon and try again.");
  };

  const attack = () => {
    if (!battle || battle.hp <= 0) return;
    const damage = 16 + Math.min(18, Math.floor((player.level - 1) * 2)) + Math.floor(Math.random() * 9);
    const enemyHp = Math.max(0, battle.enemyHp - damage);
    const log = [...battle.log, `${ja ? "あなたの攻撃！" : "You attack!"} -${damage} HP`];
    if (enemyHp <= 0) {
      setCleared((previous) => previous.includes(battle.enemy.id) ? previous : [...previous, battle.enemy.id]);
      setBattle({ ...battle, enemyHp: 0, log: [...log, ja ? `${battle.enemy.japaneseName}を倒した！` : `${battle.enemy.name} was defeated!`] });
      setNotice(ja ? `勝利！ 報酬予定：${battle.enemy.xp} XP / ${battle.enemy.gold} Gold` : `Victory! Planned reward: ${battle.enemy.xp} XP / ${battle.enemy.gold} Gold`);
      return;
    }
    setBattle({ ...battle, enemyHp, phase: "enemy", log });
  };

  const defend = () => {
    if (!battle || battle.hp <= 0 || battle.phase !== "player") return;
    setBattle({ ...battle, defending: true, phase: "enemy", log: [...battle.log, ja ? "防御態勢を取った。" : "You brace for impact."] });
  };

  const enemyTurnNow = () => {
    if (!battle || battle.hp <= 0 || battle.enemyHp <= 0 || battle.phase !== "enemy") return;
    enemyTurn(battle, battle.hp, "", battle.defending);
  };

  const leaveBattle = () => {
    setBattle(null);
    setNotice("");
  };

  const resetProgress = () => {
    if (!window.confirm(ja ? "ダンジョンの進行状況をリセットしますか？" : "Reset all dungeon progress?")) return;
    setCleared([]);
    setBattle(null);
    setNotice("");
  };

  const hpPercent = battle ? Math.max(0, (battle.hp / player.maxHp) * 100) : 100;
  const enemyPercent = battle ? Math.max(0, (battle.enemyHp / battle.enemy.hp) * 100) : 100;

  if (!ready) return <div className="py-20 text-center font-display text-xl">{ja ? "ダンジョンを読み込み中..." : "Loading dungeon..."}</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="mb-3 inline-flex items-center gap-2 text-sm text-[#66727b] hover:text-ink"><ArrowLeft size={16} />{ja ? "ダッシュボードへ戻る" : "Back to dashboard"}</Link>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{ja ? "深淵のダンジョン" : "THE ABYSS DUNGEON"}</h1>
          <p className="mt-1 text-sm text-[#68747c]">{ja ? "5つの戦いを突破し、最奥のボスを倒そう。" : "Survive five encounters and defeat the final boss."}</p>
        </div>
        <div className="rounded-md border-2 border-[#b88b3b] bg-[#202b36] px-4 py-2 text-right text-white shadow-[4px_4px_0_#111923]">
          <div className="font-mono text-xs tracking-widest text-[#e7bd70]">{ja ? "冒険者" : "ADVENTURER"}</div>
          <div className="font-display text-lg">{player.playerName}</div>
          <div className="text-xs text-[#d5dce1]">LV {player.level} · {player.hp}/{player.maxHp} HP</div>
        </div>
      </div>

      {battle ? (
        <section className="overflow-hidden border-4 border-[#53616b] bg-[#17212b] text-white shadow-[8px_8px_0_#c7c1b5]">
          <div className="flex items-center justify-between border-b-2 border-[#69747c] bg-[#273440] px-4 py-3">
            <span className="font-mono text-xs tracking-[0.2em] text-[#e8c477]">{battle.enemy.boss ? "FINAL ENCOUNTER" : "ENCOUNTER"}</span>
            <span className="font-mono text-xs text-[#c5cdd2]">{ja ? "戦闘中" : "TURN-BASED BATTLE"}</span>
          </div>
          <div
                className="relative flex min-h-[380px] sm:min-h-[440px] flex-col items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat px-2 py-3"
            style={{
              backgroundImage:
                  "linear-gradient(rgba(0,0,0,0.18), rgba(0,0,0,0.18)), url('/images/background/background.jpg')",
  }}
>
            <div className="absolute inset-x-0 bottom-10 h-8 border-y border-white/10 bg-black/20" />
            <div className="relative z-10 mt-36 text-center">
              <Image
                src={battle.enemy.image}
                alt={ja ? battle.enemy.japaneseName : battle.enemy.name}
                width={256}
                height={256}
                className={`mx-auto select-none object-contain drop-shadow-[0_12px_8px_rgba(0,0,0,0.6)] ${ENEMY_IMAGE_SIZE[battle.enemy.id] ?? "h-56 w-56 sm:h-64 sm:w-64"}`}
              />
              <div className="mt-1 font-display text-xl font-bold tracking-wide sm:text-2xl">{ja ? battle.enemy.japaneseName : battle.enemy.name}</div>
              <div className="mt-1 text-xs tracking-widest text-[#c1cbd2]">{ja ? battle.enemy.japaneseTitle : battle.enemy.title}</div>
            </div>
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded border border-white/15 bg-black/35 px-3 py-2 text-xs"><Skull size={15} />{ja ? "敵のみ表示" : "ENEMY ENCOUNTER"}</div>
          </div>

          <div className="grid gap-4 border-t-2 border-[#69747c] bg-[#202b36] p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-xs"><span>{ja ? "敵HP" : "ENEMY HP"}</span><span className="font-mono">{battle.enemyHp}/{battle.enemy.hp}</span></div>
              <div className="h-3 border border-white/20 bg-black/50 p-[2px]"><div className="h-full bg-[#bd4b4b] transition-all" style={{ width: `${enemyPercent}%` }} /></div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span>{ja ? "あなたのHP" : "YOUR HP"}</span><span className="font-mono">{battle.hp}/{player.maxHp}</span></div>
              <div className="h-3 border border-white/20 bg-black/50 p-[2px]"><div className="h-full bg-[#55a66c] transition-all" style={{ width: `${hpPercent}%` }} /></div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/10 p-4 sm:grid-cols-[1fr_1fr]">
            <div className="min-h-28 border border-white/15 bg-black/25 p-3 font-mono text-xs leading-6 text-[#d9e0e4]" aria-live="polite">
              <div className="mb-1 text-[10px] tracking-widest text-[#e8c477]">{ja ? "バトルログ" : "BATTLE LOG"}</div>
              {battle.log.slice(-4).map((line, index) => <div key={`${line}-${index}`}>› {line}</div>)}
              {battle.hp <= 0 && <div className="mt-1 text-[#ef9b9b]">{ja ? "敗北…" : "DEFEATED…"}</div>}
              {battle.enemyHp <= 0 && <div className="mt-1 text-[#f1ce82]">{ja ? "勝利！" : "VICTORY!"}</div>}
            </div>
            <div>
              <div className="mb-2 font-mono text-[10px] tracking-widest text-[#e8c477]">{ja ? "コマンド" : "COMMAND"}</div>
              {battle.enemyHp <= 0 ? (
                <button onClick={leaveBattle} className="w-full border-2 border-[#e2b65f] bg-[#c28e35] px-4 py-3 font-display text-sm text-[#1d2730] shadow-[3px_3px_0_#805d2b] hover:bg-[#e0b65f]">{ja ? "ダンジョンに戻る" : "RETURN TO DUNGEON"}</button>
              ) : battle.hp <= 0 ? (
                <button onClick={leaveBattle} className="w-full border-2 border-white/20 bg-[#364451] px-4 py-3 font-display text-sm hover:bg-[#465665]">{ja ? "戻る" : "RETURN"}</button>
              ) : battle.phase === "enemy" ? (
                <button onClick={enemyTurnNow} className="w-full border-2 border-[#e2b65f] bg-[#c28e35] px-4 py-3 font-display text-sm text-[#1d2730] shadow-[3px_3px_0_#805d2b] hover:bg-[#e0b65f]">{ja ? "敵のターンへ進む" : "END TURN — ENEMY ACTS"}</button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={attack} disabled={battle.phase !== "player"} className="flex items-center justify-center gap-2 border-2 border-[#b74d43] bg-[#873b36] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#482522] hover:bg-[#a84940]"><Swords size={16} />{ja ? "攻撃" : "ATTACK"}</button>
                  <button onClick={defend} disabled={battle.phase !== "player"} className="flex items-center justify-center gap-2 border-2 border-[#7894a5] bg-[#40596b] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#263743] hover:bg-[#526f83]"><Shield size={16} />{ja ? "防御" : "DEFEND"}</button>
                  <button type="button" disabled title={ja ? "回復ポーションを所持していません" : "You don't have any healing potions"} className="flex cursor-not-allowed items-center justify-center gap-2 border-2 border-[#59635d] bg-[#303a34] px-3 py-3 font-display text-xs text-[#9ba69e] opacity-70"><FlaskConical size={16} />{ja ? "アイテムなし" : "NO ITEMS"}</button>
                  <button onClick={leaveBattle} className="flex items-center justify-center gap-2 border-2 border-[#8c9298] bg-[#4b535b] px-3 py-3 font-display text-xs shadow-[3px_3px_0_#292f35] hover:bg-[#626c76]"><DoorOpen size={16} />{ja ? "逃げる" : "RUN"}</button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="border-2 border-[#53616b] bg-[#202b36] p-4 text-white shadow-[5px_5px_0_#c7c1b5] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><div className="font-mono text-xs tracking-[0.2em] text-[#e7bd70]">DUNGEON PROGRESS</div><div className="mt-1 font-display text-xl">{cleared.length}/5 {ja ? "エリア制覇" : "ENCOUNTERS CLEARED"}</div></div>
              <div className="flex items-center gap-1.5" aria-label={`${cleared.length} of 5 cleared`}>{ENEMIES.map((enemy) => <span key={enemy.id} className={`h-2.5 w-7 border border-white/20 ${cleared.includes(enemy.id) ? "bg-[#d4a84e]" : "bg-[#111923]"}`} />)}</div>
            </div>
            <div className="mt-5 rounded border border-white/10 bg-[#111923] px-4 py-5">
              <div className="mb-3 flex items-center justify-between text-[10px] font-mono tracking-[0.2em] text-[#9eabb4]"><span>{ja ? "入口" : "ENTRANCE"}</span><span>{ja ? "最深部" : "DEEPEST FLOOR"}</span></div>
              <div className="mx-auto flex max-w-xl flex-col items-center">
                {ENEMIES.map((enemy, index) => {
                  const done = cleared.includes(enemy.id);
                  const locked = index !== nextIndex && !done;
                  const current = index === nextIndex;
                  return (
                    <div key={enemy.id} className="flex w-full flex-col items-center">
                      {current && <div className="mb-2 flex items-center gap-2 rounded-full border border-[#d5b56f] bg-[#303d48] px-3 py-1 text-xs text-[#f0d18e]"><span className="text-lg">🧙</span><span>{ja ? "あなたの位置" : "YOUR POSITION"}</span></div>}
                      <button type="button" disabled={!current} onClick={() => startBattle(enemy)} className={`group relative flex w-full max-w-md items-center gap-4 border-2 px-4 py-3 text-left transition ${done ? "border-[#a8894c] bg-[#354239]" : current ? "border-[#e2b65f] bg-[#3b4140] shadow-[4px_4px_0_#8b692f] hover:-translate-y-0.5 hover:bg-[#4b4b3d]" : "border-[#394651] bg-[#202a34] opacity-55"}`}>
                        <span className={`grid h-12 w-12 shrink-0 place-items-center border-2 text-xl ${done ? "border-[#d6b66f] bg-[#4d583e]" : enemy.boss ? "border-[#b75c51] bg-[#512e31]" : "border-[#667783] bg-[#303d48]"}`}>{done ? <Check size={22} className="text-[#e8c477]" /> : enemy.boss ? <Crown size={22} className="text-[#e8a7a0]" /> : <Swords size={22} className="text-[#e1c17c]" />}</span>
                        <span className="min-w-0 flex-1"><span className="block font-display text-sm tracking-wide">{ja ? enemy.japaneseName : enemy.name}</span><span className="mt-1 block text-xs text-[#aeb9c0]">{ja ? enemy.japaneseTitle : enemy.title}</span><span className="mt-1 block font-mono text-[10px] text-[#d4b36f]">{enemy.boss ? "BOSS" : `FLOOR 0${index + 1}`}</span></span>
                        <span className="text-right text-xs text-[#c3cbd0]">{done ? (ja ? "撃破済み" : "CLEARED") : locked ? <Lock size={16} /> : <span className="text-[#f0cd83]">{ja ? "挑戦する →" : "FIGHT →"}</span>}</span>
                      </button>
                      {index < ENEMIES.length - 1 && <div className={`h-7 w-1 border-x border-dashed ${cleared.includes(enemy.id) ? "border-[#d4a84e] bg-[#8d713c]" : "border-[#596672] bg-[#34404a]"}`} />}
                    </div>
                  );
                })}
                <div className="mt-4 text-center text-[10px] font-mono tracking-[0.2em] text-[#77858e]">{ja ? "ここから先は勇者のみ" : "ONLY THE BRAVE MAY PROCEED"}</div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#aeb9c0]"><span>{allCleared ? (ja ? "ダンジョン完全制覇！" : "DUNGEON CONQUERED!") : ja ? "次の敵を選んで戦闘開始" : "Select the glowing node to begin your next battle."}</span><button onClick={resetProgress} className="inline-flex items-center gap-1.5 text-[#c9b17d] hover:text-white"><RotateCcw size={13} />{ja ? "進行状況をリセット" : "Reset progress"}</button></div>
          </section>
          {allCleared && <div className="border-2 border-[#b88b3b] bg-[#fff6df] p-5 text-center text-ink"><Crown className="mx-auto mb-2 text-[#b88b3b]" size={30} /><h2 className="font-display text-xl">{ja ? "ダンジョン制覇！" : "DUNGEON CONQUERED!"}</h2><p className="mt-1 text-sm">{ja ? "深淵のドラゴンを倒しました。おめでとう！" : "You defeated the Abyss Dragon. Your legend grows!"}</p></div>}
        </>
      )}
      {notice && !battle && <div role="status" className="border border-[#c5a35f] bg-[#fff6df] px-4 py-3 text-sm text-[#59451f]">{notice}</div>}
      {(battle?.enemyHp === 0 || battle?.hp === 0) && notice && <div role="status" className="border border-[#c5a35f] bg-[#fff6df] px-4 py-3 text-sm text-[#59451f]">{notice}</div>}
      <div className="text-center text-[11px] text-[#7b858b]">{ja ? "戦闘中のHPは仮の値です。既存のプレイヤーステータスはまだ変更されません。" : "Battle HP is temporary in this first version. Your main player stats are not changed yet."}</div>
    </div>
  );
}
