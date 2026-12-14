
"use client";

import { supabase } from "@/lib/supabase";
import { useEffect,useState } from "react";
import { Alegreya } from "next/font/google";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import {
  QuestTimer,
  saveQuestTimer,
  clearQuestTimer,
} from "../components/QuestTimer";

const MAX_ACTIVE_QUESTS = 5;

const display = Alegreya({ subsets: ["latin"], weight: ["600", "700"] });

const INTEREST_CATEGORIES = [
  {
    name: "Sports & Fitness",
    icon: "⚽",
    description: "Exercise, running and sports",
    descriptionJa: "運動、ランニング、スポーツ",
  },
  {
    name: "Gaming",
    icon: "🎮",
    description: "Video games and challenges",
    descriptionJa: "ゲーム、チャレンジ",
  },
  {
    name: "Anime & Manga",
    icon: "🌸",
    description: "Anime and manga-inspired activities",
    descriptionJa: "アニメ、漫画に関連する活動",
  },
  {
    name: "Learning & Study",
    icon: "📚",
    description: "Languages, exams and studying",
    descriptionJa: "語学、資格試験、勉強",
  },
  {
    name: "Creativity",
    icon: "🎨",
    description: "Art, music and writing",
    descriptionJa: "アート、音楽、創作",
  },
  {
    name: "Reading & Knowledge",
    icon: "📖",
    description: "Books and discovering knowledge",
    descriptionJa: "読書、知識の発見",
  },
  {
    name: "Lifestyle & Habits",
    icon: "🌱",
    description: "Daily routines and productivity",
    descriptionJa: "日常習慣、生産性向上",
  },
  {
    name: "Technology & Career",
    icon: "💻",
    description: "Programming, IT and career skills",
    descriptionJa: "プログラミング、IT、キャリア",
  },
];

function rollTimerMinutes(estimate: number) {
  const base = Math.max(10, Math.round(estimate) || 30);
  const min = Math.max(5, Math.round(base * 0.5));
  const max = Math.round(base * 1.5);

  return Math.floor(Math.random() * (max - min + 1)) + min;
}

interface AIQuest {
  title: string;
  description: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  estimatedMinutes: number;
  xpReward: number;
  goldReward: number;
  completionCondition: string;
}

interface APIResponse {
  quest?: AIQuest;
  error?: string;
  generationMode?: string;
}

export default function QuestsPage() {
  const { t, language } = useLanguage();

  const {
    player,
    activeQuests,
    completedQuests,
    toggleQuest,
    addQuest,
    loading,
    interests,
    saveInterests,
  } = useGame();

  const [title, setTitle] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const [suggestion, setSuggestion] = useState<AIQuest | null>(null);
  const [suggestionLanguage, setSuggestionLanguage] =
    useState<"en" | "ja">(language);
  const [translating, setTranslating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [aiError, setAiError] = useState("");

  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [savingInterests, setSavingInterests] = useState(false);
  const [interestError, setInterestError] = useState("");

  // Keep an unaccepted AI suggestion in the currently selected language.
  // Existing active/completed quests are intentionally left unchanged.
  useEffect(() => {
    if (!suggestion) {
      setTranslating(false);
      return;
    }

    if (suggestionLanguage === language) {
      setTranslating(false);
      return;
    }

    let cancelled = false;

    async function translatePendingSuggestion() {
      setTranslating(true);
      setAiError("");

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error(
            language === "ja" ? "先にログインしてください。" : "Please log in first."
          );
        }

        const response = await fetch("/api/quests/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            language,
            translateQuest: suggestion,
          }),
        });

        const responseText = await response.text();
        let data: APIResponse;

        try {
          data = JSON.parse(responseText) as APIResponse;
        } catch {
          throw new Error(
            `The server returned an invalid response (${response.status}).`
          );
        }

        if (!response.ok || !data.quest) {
          throw new Error(
            data.error || `Quest translation failed (${response.status}).`
          );
        }

        if (
          !data.quest.title ||
          !data.quest.description ||
          !data.quest.completionCondition
        ) {
          throw new Error(
            language === "ja"
              ? "クエストの翻訳が不完全です。もう一度お試しください。"
              : "The quest translation was incomplete. Please try again."
          );
        }

        if (!cancelled) {
          setSuggestion(data.quest);
          setSuggestionLanguage(language);
        }
      } catch (error) {
        console.error("AI quest translation error:", error);

        if (!cancelled) {
          setAiError(
            error instanceof Error
              ? error.message
              : language === "ja"
                ? "クエストを翻訳できませんでした。"
                : "Could not translate the quest."
          );
        }
      } finally {
        if (!cancelled) {
          setTranslating(false);
        }
      }
    }

    void translatePendingSuggestion();

    return () => {
      cancelled = true;
    };
  }, [language, suggestion, suggestionLanguage]);

  const slotsRemaining = Math.max(
    0,
    MAX_ACTIVE_QUESTS - activeQuests.length
  );

  const historyMode = completedQuests.length >= 3;

  async function handleSaveInterests() {
    if (selectedInterests.length === 0 || savingInterests) return;

    setSavingInterests(true);
    setInterestError("");

    try {
      await saveInterests(selectedInterests);
      setSelectedInterests([]);
    } catch (error) {
      console.error("Failed to save interests:", error);

      setInterestError(
        error instanceof Error
          ? error.message
          : "Could not save interests."
      );
    } finally {
      setSavingInterests(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();

    if (!title.trim() || activeQuests.length >= MAX_ACTIVE_QUESTS) {
      return;
    }

    clearQuestTimer(title.trim());

    await addQuest(title.trim());
    setTitle("");
  }

  async function generateAIQuest() {
    if (
      generating ||
      accepting ||
      activeQuests.length >= MAX_ACTIVE_QUESTS
    ) {
      return;
    }

    if (interests.length === 0) {
      setAiError(
        language === "ja"
          ? "AIクエストを生成する前に、興味のあるカテゴリーを選択してください。"
          : "Please select your interests before generating your first AI quest."
      );
      return;
    }

    setGenerating(true);
    setAiError("");
    setSuggestion(null);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error(t("shop.loginFirst"));
      }

      const recentCompleted = completedQuests
        .slice(-20)
        .reverse()
        .map((quest) => ({
          title: quest.title,
          xpReward: quest.xpReward,
          goldReward: quest.goldReward,
        }));

      const currentActive = activeQuests.map((quest) => ({
        title: quest.title,
        xpReward: quest.xpReward,
        goldReward: quest.goldReward,
      }));

      const response = await fetch("/api/quests/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          playerLevel: player.level,
          activeQuests: currentActive,
          completedQuests: recentCompleted,
          interests,
          availableMinutes: 30,
          language,
        }),
      });
      
      const responseText = await response.text();

      let data: APIResponse;

      try {
        data = JSON.parse(responseText) as APIResponse;
      } catch {
        console.error("Invalid API response:", responseText);

        throw new Error(
          `The server returned an invalid response (${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error || `Quest generation failed (${response.status}).`
        );
      }

      if (!data.quest || !data.quest.title) {
        throw new Error(t("quests.invalidAI"));
      }

      const quest = data.quest;

      if (
        !quest.description ||
        !quest.completionCondition ||
        !["Easy", "Medium", "Hard"].includes(quest.difficulty)
      ) {
        throw new Error(t("quests.incompleteAI"));
      }

      if (
        currentActive.some(
          (q) =>
            q.title.toLowerCase().trim() ===
            quest.title.toLowerCase().trim()
        )
      ) {
        throw new Error(t("quests.duplicateAI"));
      }

      setSuggestion(quest);
      setSuggestionLanguage(language);
    } catch (error) {
      console.error("AI quest generation error:", error);

      setAiError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function acceptAIQuest() {
    if (
      !suggestion ||
      accepting ||
      activeQuests.length >= MAX_ACTIVE_QUESTS
    ) {
      return;
    }

    setAccepting(true);
    setAiError("");

    try {
      await addQuest(
        suggestion.title,
        suggestion.xpReward,
        suggestion.goldReward
      );

      saveQuestTimer(
        suggestion.title,
        rollTimerMinutes(suggestion.estimatedMinutes)
      );

      setSuggestion(null);
    } catch (error) {
      console.error("Failed to accept AI quest:", error);
      setAiError(t("quests.acceptFailed"));
    } finally {
      setAccepting(false);
    }
  }

  function rejectAIQuest() {
    if (accepting) return;

    setSuggestion(null);
    setAiError("");
  }

  if (loading) {
    return <div className="p-6 text-[#5b6770]">{t("quests.loading")}</div>;
  }

  const xpPercent = Math.min(100, Math.max(0, player.xp));

  return (
    <div className="space-y-8 text-[#17212b]">

      {/* Header */}
      <header className="border-b border-[#d8dcd7] pb-6">
        <h1 className={`${display.className} text-5xl font-bold`}>
          {t("quests.title")}
        </h1>

        <p className="mt-2 max-w-md text-[#5b6770]">
          {t("quests.subtitle")}
        </p>
      </header>

      {/* Progress and slots */}
      <section className="grid gap-6 rounded-lg border border-[#d8dcd7] bg-white p-5 sm:grid-cols-2">

        <div>
          <div className="flex items-baseline justify-between">
            <span className={`${display.className} text-2xl font-bold`}>
              {t("quests.level", { level: player.level })}
            </span>

            <span className="text-sm text-[#5b6770]">
              {player.xp} / 100 XP
            </span>
          </div>

          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e4e7e3]"
            role="progressbar"
            aria-valuenow={xpPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t("quests.xpProgress")}
          >
            <div
              className="h-full rounded-full bg-[#1f6f6b] transition-[width] duration-500"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className={`${display.className} text-2xl font-bold`}>
              {t("quests.slots")}
            </span>

            <span className="text-sm text-[#5b6770]">
              {t("quests.slotsUsed", {
                used: activeQuests.length,
                max: MAX_ACTIVE_QUESTS,
              })}
            </span>
          </div>

          <div className="mt-3 flex gap-2">
            {Array.from({ length: MAX_ACTIVE_QUESTS }).map((_, index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-sm ${
                  index < activeQuests.length
                    ? "bg-[#c8932b]"
                    : "bg-[#e4e7e3]"
                }`}
              />
            ))}
          </div>

          {slotsRemaining === 0 && (
            <p className="mt-2 text-sm text-[#5b6770]">
              {t("quests.slotsFull")}
            </p>
          )}
        </div>
      </section>

      {/* New player interest selection */}
      {interests.length === 0 && (
        <section className="rounded-lg border border-[#d8dcd7] bg-white p-6">

          <h2 className={`${display.className} text-3xl font-bold`}>
            {language === "ja"
              ? "冒険のジャンルを選ぼう"
              : "Choose Your Adventure"}
          </h2>

          <p className="mt-2 max-w-xl text-[#5b6770]">
            {language === "ja"
              ? "好きなジャンルを選択してください。Quest Masterがあなたに合った最初のクエストを作成します。複数選択できます。"
              : "Choose the categories you enjoy. Quest Master will use your interests to create your first personalized quests. You can select multiple categories."}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {INTEREST_CATEGORIES.map((item) => {
              const selected = selectedInterests.includes(item.name);

              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedInterests((previous) =>
                      selected
                        ? previous.filter((value) => value !== item.name)
                        : [...previous, item.name]
                    );

                    setInterestError("");
                  }}
                  className={`rounded-lg border p-4 text-left transition ${
                    selected
                      ? "border-[#1f6f6b] bg-[#e8f2ef] ring-2 ring-[#1f6f6b]/20"
                      : "border-[#d8dcd7] bg-[#f8faf8] hover:border-[#1f6f6b]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{item.icon}</span>

                    {selected && (
                      <span className="font-bold text-[#1f6f6b]">
                        ✓
                      </span>
                    )}
                  </div>

                  <p className="mt-3 font-semibold">
                    {item.name}
                  </p>

                  <p className="mt-1 text-xs text-[#5b6770]">
                    {language === "ja"
                      ? item.descriptionJa
                      : item.description}
                  </p>
                </button>
              );
            })}

          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-sm text-[#5b6770]">
              {language === "ja"
                ? `選択中: ${selectedInterests.length} / 8`
                : `Selected: ${selectedInterests.length} / 8`}
            </p>

            <button
              type="button"
              onClick={handleSaveInterests}
              disabled={selectedInterests.length === 0 || savingInterests}
              className="rounded-md bg-[#1f6f6b] px-6 py-3 font-semibold text-white transition hover:bg-[#195b57] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {savingInterests
                ? language === "ja"
                  ? "保存中..."
                  : "Saving..."
                : language === "ja"
                  ? "興味を保存する"
                  : "Save My Interests"}
            </button>

          </div>

          {interestError && (
            <p className="mt-3 text-sm text-red-600">
              {interestError}
            </p>
          )}

        </section>
      )}

      {/* Quest Master */}
      <section className="rounded-lg border-l-4 border-[#c8932b] bg-[#17212b] p-6 text-[#eef0ec]">

        <h2 className={`${display.className} text-3xl font-bold`}>
          {t("quests.questMaster")}
        </h2>

        <p className="mt-2 max-w-lg text-[#b9c1c7]">
          {t("quests.questMasterDescription")}
        </p>

        {/* Generation mode indicator */}
        {interests.length > 0 && (
          <p className="mt-3 text-sm text-[#e4b155]">
            {historyMode
              ? language === "ja"
                ? "履歴ベースのクエスト生成"
                : "History-based quest generation"
              : language === "ja"
                ? "あなたの興味に基づくクエスト生成"
                : "Interest-based quest generation"}
          </p>
        )}
        {generating && (
  <div
    className="mt-5 flex items-center gap-3 rounded-md border border-[#e4b155]/30 bg-white/5 px-4 py-4 text-sm text-[#eef0ec]"
    role="status"
    aria-live="polite"
  >
    <span
      aria-hidden="true"
      className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-[#e4b155]/30 border-t-[#e4b155]"
    />

    <span>
      {language === "ja"
        ? "Quest Masterがクエストを準備しています。AIが混み合っている場合は自動で再試行しますので、そのままお待ちください..."
        : "Quest Master is preparing your quest. If the AI is busy, we'll automatically retry. Please wait..."}
    </span>
  </div>
)}
        {!suggestion && (
          <button
            type="button"
            onClick={generateAIQuest}
            disabled={
              generating ||
              accepting ||
              slotsRemaining === 0 ||
              interests.length === 0
            }
            className="mt-5 rounded-md bg-[#c8932b] px-5 py-3 font-semibold text-[#17212b] transition hover:bg-[#d9a43a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4b155] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {generating
              ? t("quests.readingHistory")
              : t("quests.ask")}
          </button>
        )}

        {interests.length === 0 && (
          <p className="mt-3 text-sm text-[#b9c1c7]">
            {language === "ja"
              ? "最初に興味のあるジャンルを選択してください。"
              : "Choose and save your interests above to unlock AI quest generation."}
          </p>
        )}

        {aiError && (
          <p className="mt-4 border-l-2 border-[#f2a09a] pl-3 text-sm text-[#f2a09a]">
            {aiError}
          </p>
        )}

        {/* AI suggestion */}
        {suggestion && (
          <div className="mt-6 border-t border-white/15 pt-6">

            {translating && (
              <p
                className="mb-3 text-sm text-[#e4b155]"
                role="status"
                aria-live="polite"
              >
                {language === "ja" ? "クエストを翻訳中..." : "Translating quest..."}
              </p>
            )}

            <p className="text-sm text-[#e4b155]">
              {suggestion.category}
            </p>

            <h3 className={`${display.className} mt-1 text-3xl font-bold`}>
              {suggestion.title}
            </h3>

            <p className="mt-3 max-w-xl leading-7 text-[#d5dade]">
              {suggestion.description}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">

              <div>
                <dt className="text-sm text-[#b9c1c7]">
                  {t("quests.difficulty")}
                </dt>

                <dd className="font-semibold">
                  {t(`difficulty.${suggestion.difficulty}`)}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-[#b9c1c7]">
                  {t("quests.timer")}
                </dt>

                <dd className="font-semibold">
                  {t("quests.random")}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-[#b9c1c7]">
                  {t("quests.reward")}
                </dt>

                <dd className="font-semibold">
                  +{suggestion.xpReward} XP
                </dd>
              </div>

              <div>
                <dt className="text-sm text-[#b9c1c7]">
                  {t("common.gold")}
                </dt>

                <dd className="font-semibold text-[#e4b155]">
                  +{suggestion.goldReward}
                </dd>
              </div>

            </dl>

            <p className="mt-5 max-w-xl text-[#d5dade]">
              <span className="font-semibold text-[#eef0ec]">
                {t("quests.toFinish")}
              </span>{" "}
              {suggestion.completionCondition}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">

              <button
                type="button"
                onClick={acceptAIQuest}
                disabled={
                  accepting ||
                  translating ||
                  activeQuests.length >= MAX_ACTIVE_QUESTS
                }
                className="rounded-md bg-[#c8932b] px-5 py-3 font-semibold text-[#17212b] transition hover:bg-[#d9a43a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4b155] disabled:opacity-50"
              >
                {accepting
                  ? t("quests.accepting")
                  : t("quests.acceptStart")}
              </button>

              <button
                type="button"
                onClick={rejectAIQuest}
                disabled={accepting}
                className="rounded-md border border-white/30 px-5 py-3 font-semibold text-[#eef0ec] transition hover:bg-white/10 disabled:opacity-50"
              >
                {t("quests.pass")}
              </button>

            </div>
          </div>
        )}

      </section>

      {/* Active quests */}
      <section>

        <div className="mb-3 flex items-baseline justify-between">
          <h2 className={`${display.className} text-3xl font-bold`}>
            {t("quests.active")}
          </h2>
        </div>

        <form onSubmit={handleAdd} className="mb-4 flex gap-3">

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("quests.writeOwn")}
            aria-label={t("quests.writeOwn")}
            disabled={slotsRemaining === 0}
            className="min-w-0 flex-1 rounded-md border border-[#c3c9c4] bg-white px-4 py-3 placeholder:text-[#8a949b] focus:border-[#1f6f6b] focus:outline-none focus:ring-2 focus:ring-[#1f6f6b]/25 disabled:bg-[#eef0ec]"
          />

          <button
            type="submit"
            disabled={!title.trim() || slotsRemaining === 0}
            className="rounded-md bg-[#17212b] px-5 py-3 font-semibold text-white transition hover:bg-[#2a3846] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t("quests.add")}
          </button>

        </form>

        <div className="rounded-lg border border-[#d8dcd7] bg-white">

          {activeQuests.length === 0 ? (
            <p className="p-6 text-[#5b6770]">
              No active quests. Ask the {t("quests.questMaster")} for one, or write your own.
            </p>
          ) : (

            <ul className="divide-y divide-[#e4e7e3]">

              {activeQuests.map((quest) => (
                <li
                  key={quest.id}
                  className="flex items-start gap-4 p-4"
                >

                  <button
                    type="button"
                    onClick={() => {
                      clearQuestTimer(quest.title);
                      void toggleQuest(quest.id);
                    }}
                    aria-label={t("quests.completeAria", {
                      title: quest.title,
                    })}
                    className="mt-0.5 h-6 w-6 shrink-0 rounded-full border-2 border-[#9aa4ab] transition hover:border-[#1f6f6b] hover:bg-[#1f6f6b]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f6f6b]"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-medium">
                      {quest.title}
                    </p>

                    <QuestTimer title={quest.title} />
                  </div>

                  <span className="shrink-0 pt-0.5 text-sm font-semibold text-[#1f6f6b]">
                    +{quest.xpReward} XP
                  </span>

                </li>
              ))}

            </ul>
          )}

        </div>
      </section>

      {/* Quest history */}
      <section className="overflow-hidden rounded-lg border border-[#d8dcd7] bg-white">

        <button
          type="button"
          onClick={() => setShowHistory(!showHistory)}
          aria-expanded={showHistory}
          aria-controls="quest-history"
          className="group flex w-full items-center justify-between p-5 text-left transition-colors duration-300 hover:bg-[#f5f6f4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1f6f6b]"
        >

          <div>
            <h2 className={`${display.className} text-2xl font-bold`}>
              {t("quests.finished")}
            </h2>

            <p className="mt-1 text-sm text-[#5b6770]">
              {t("quests.completedCount", {
                count: completedQuests.length,
              })}
            </p>
          </div>

          <span className="flex items-center gap-2 text-sm font-semibold text-[#1f6f6b]">

            {showHistory
              ? t("quests.hide")
              : t("quests.show")}

            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className={`h-5 w-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                showHistory ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 8l5 5 5-5" />
            </svg>

          </span>
        </button>

        <div
          id="quest-history"
          inert={!showHistory}
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            showHistory
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >

          <div className="min-h-0 overflow-hidden">
            <div className="border-t border-[#e4e7e3]">

              {completedQuests.length === 0 ? (
                <p className="p-5 text-[#5b6770]">
                  {t("quests.noneFinished")}
                </p>
              ) : (

                <ul className="max-h-96 divide-y divide-[#e4e7e3] overflow-y-auto">

                  {[...completedQuests].reverse().map((quest, index) => (
                    <li
                      key={quest.id}
                      style={{
                        transitionDelay: showHistory
                          ? `${Math.min(index, 8) * 55 + 120}ms`
                          : "0ms",
                      }}
                      className={`flex items-center gap-4 px-5 py-3 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        showHistory
                          ? "translate-y-0 opacity-100"
                          : "-translate-y-2 opacity-0"
                      }`}
                    >

                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1f6f6b]/10 text-sm text-[#1f6f6b]"
                      >
                        ✓
                      </span>

                      <span className="min-w-0 flex-1 text-[#5b6770]">
                        {quest.title}
                      </span>

                      <span className="shrink-0 text-sm font-semibold text-[#1f6f6b]">
                        +{quest.xpReward} XP
                      </span>

                    </li>
                  ))}

                </ul>
              )}

            </div>
          </div>
        </div>

      </section>

    </div>
  );
}
