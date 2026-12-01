"use client";

import { supabase } from "@/lib/supabase";
import { useState } from "react";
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

// The countdown is a surprise: anywhere from half to one-and-a-half times
// the AI's estimate (never under 5 minutes). It is rolled when you accept.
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
  } = useGame();

  const [title, setTitle] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const [suggestion, setSuggestion] = useState<AIQuest | null>(null);
  const [generating, setGenerating] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [aiError, setAiError] = useState("");

  const slotsRemaining = Math.max(
    0,
    MAX_ACTIVE_QUESTS - activeQuests.length
  );

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();

    if (
      !title.trim() ||
      activeQuests.length >= MAX_ACTIVE_QUESTS
    ) {
      return;
    }

    // A manual quest never has a timer, so drop any old one with this title.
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

      // Send the most recent completed quests, newest first.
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

      // Basic response validation.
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

      // Start a live countdown with a random length.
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
        <h1 className={`${display.className} text-5xl font-bold`}>{t("quests.title")}</h1>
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
            <span className="text-sm text-[#5b6770]">{player.xp} / 100 XP</span>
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
              {t("quests.slotsUsed", { used: activeQuests.length, max: MAX_ACTIVE_QUESTS })}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            {Array.from({ length: MAX_ACTIVE_QUESTS }).map((_, index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-sm ${
                  index < activeQuests.length ? "bg-[#c8932b]" : "bg-[#e4e7e3]"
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

      {/* Quest Master */}
      <section className="rounded-lg border-l-4 border-[#c8932b] bg-[#17212b] p-6 text-[#eef0ec]">
        <h2 className={`${display.className} text-3xl font-bold`}>
          {t("quests.questMaster")}
        </h2>
        <p className="mt-2 max-w-lg text-[#b9c1c7]">
          {t("quests.questMasterDescription")}
        </p>

        {!suggestion && (
          <button
            type="button"
            onClick={generateAIQuest}
            disabled={generating || accepting || slotsRemaining === 0}
            className="mt-5 rounded-md bg-[#c8932b] px-5 py-3 font-semibold text-[#17212b] transition hover:bg-[#d9a43a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4b155] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {generating ? t("quests.readingHistory") : t("quests.ask")}
          </button>
        )}

        {aiError && (
          <p className="mt-4 border-l-2 border-[#f2a09a] pl-3 text-sm text-[#f2a09a]">
            {aiError}
          </p>
        )}

        {suggestion && (
          <div className="mt-6 border-t border-white/15 pt-6">
            <p className="text-sm text-[#e4b155]">{suggestion.category}</p>
            <h3 className={`${display.className} mt-1 text-3xl font-bold`}>
              {suggestion.title}
            </h3>
            <p className="mt-3 max-w-xl leading-7 text-[#d5dade]">
              {suggestion.description}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              <div>
                <dt className="text-sm text-[#b9c1c7]">{t("quests.difficulty")}</dt>
                <dd className="font-semibold">{t(`difficulty.${suggestion.difficulty}`)}</dd>
              </div>
              <div>
                <dt className="text-sm text-[#b9c1c7]">{t("quests.timer")}</dt>
                <dd className="font-semibold">{t("quests.random")}</dd>
              </div>
              <div>
                <dt className="text-sm text-[#b9c1c7]">{t("quests.reward")}</dt>
                <dd className="font-semibold">+{suggestion.xpReward} XP</dd>
              </div>
              <div>
                <dt className="text-sm text-[#b9c1c7]">{t("common.gold")}</dt>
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
                disabled={accepting || activeQuests.length >= MAX_ACTIVE_QUESTS}
                className="rounded-md bg-[#c8932b] px-5 py-3 font-semibold text-[#17212b] transition hover:bg-[#d9a43a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4b155] disabled:opacity-50"
              >
                {accepting ? t("quests.accepting") : t("quests.acceptStart")}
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
                <li key={quest.id} className="flex items-start gap-4 p-4">
                  <button
                    type="button"
                    onClick={() => {
                      clearQuestTimer(quest.title);
                      void toggleQuest(quest.id);
                    }}
                    aria-label={t("quests.completeAria", { title: quest.title })}
                    className="mt-0.5 h-6 w-6 shrink-0 rounded-full border-2 border-[#9aa4ab] transition hover:border-[#1f6f6b] hover:bg-[#1f6f6b]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f6f6b]"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-medium">{quest.title}</p>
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
              {t("quests.completedCount", { count: completedQuests.length })}
            </p>
          </div>

          <span className="flex items-center gap-2 text-sm font-semibold text-[#1f6f6b]">
            {showHistory ? t("quests.hide") : t("quests.show")}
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

        {/* The panel stays mounted so it can animate open and closed. */}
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