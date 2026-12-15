
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useGame } from "../context/GameContext";

export default function QuestGuardian() {
  const { player, activeQuests, completedQuests, loading } = useGame();

  const [loggedIn, setLoggedIn] = useState(false);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(false);
  const [message, setMessage] = useState("");

  const [pos, setPos] = useState({ x: 24, y: 24 });

  const lastMessage = useRef("");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const language =
    typeof document !== "undefined" &&
    document.documentElement.lang === "ja"
      ? "ja"
      : "en";

  // Check whether the player is logged in.
  useEffect(() => {
    let alive = true;

    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (alive) setLoggedIn(!!session);
    };

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session);
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  // Restore the player's mute preference.
  useEffect(() => {
    const restore = window.setTimeout(() => {
      setMuted(localStorage.getItem("questguardian_muted") === "true");
    }, 0);
    return () => window.clearTimeout(restore);
  }, []);

  // Move fairy to a different corner every 60 seconds.
  useEffect(() => {
    if (!loggedIn) return;

    const moveToCorner = () => {
      const margin = 24;
      const fairySize = 68;

      const maxX = Math.max(
        margin,
        window.innerWidth - fairySize - margin
      );

      const maxY = Math.max(
        margin,
        window.innerHeight - fairySize - margin
      );

      const corners = [
        { x: margin, y: margin },
        { x: maxX, y: margin },
        { x: margin, y: maxY },
        { x: maxX, y: maxY },
      ];

      setPos((current) => {
        const available = corners.filter(
          (corner) =>
            corner.x !== current.x || corner.y !== current.y
        );

        return available[
          Math.floor(Math.random() * available.length)
        ];
      });
    };

    const interval = setInterval(moveToCorner, 50000);
    

    return () => clearInterval(interval);
  }, [loggedIn]);

  const createMessage = useCallback(() => {
    const activeCount = activeQuests.length;
    const completedCount = completedQuests.length;
    const nextQuest = activeQuests[0]?.title;

    const messages =
      language === "ja"
        ? [
            `冒険者よ、現在レベル${player.level}！一歩ずつ成長しているぞ！`,
            `これまでに${completedCount}個のクエストを達成したな！その調子だ！`,
            `現在のXPは${player.xp}！次のレベルを目指そう！`,
            activeCount > 0
              ? `「${nextQuest}」が待っているぞ！少しずつ進めよう！`
              : "新しいクエストに挑戦する時間だ！",
            "焦らなくていい。小さな一歩も立派な冒険だ！",
            "今日の努力は未来の自分へのプレゼントだぞ！",
            "休憩も冒険の一部だ。自分のペースで進もう！",
          ]
        : [
            `Adventurer! You're now Level ${player.level}. Keep growing!`,
            `You've completed ${completedCount} quests so far. That's real progress!`,
            `You have ${player.xp} XP. Your next level is waiting!`,
            activeCount > 0
              ? `Your quest "${nextQuest}" is waiting. Let's make some progress!`
              : "A new adventure is waiting. Ready for another quest?",
            "Don't rush. Even one small step is a victory!",
            "Today's effort is a gift to your future self!",
            "Remember, rest is part of the adventure too!",
          ];

    const available = messages.filter(
      (item) => item !== lastMessage.current
    );

    const next =
      available[Math.floor(Math.random() * available.length)];

    lastMessage.current = next;
    return next;
  }, [activeQuests, completedQuests, language, player.level, player.xp]);

  const showMessage = useCallback(() => {
    if (muted || !loggedIn || loading) return;

    setMessage(createMessage());
    setVisible(true);

    if (hideTimer.current) clearTimeout(hideTimer.current);

    hideTimer.current = setTimeout(() => {
      setVisible(false);
    }, 15000);
  }, [createMessage, loading, loggedIn, muted]);

  // First greeting, then a new message every minute.
  useEffect(() => {
    if (!loggedIn || loading || muted) return;

    const firstMessage = setTimeout(showMessage, 3000);
    const interval = setInterval(showMessage, 60000);

    return () => {
      clearTimeout(firstMessage);
      clearInterval(interval);

      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [showMessage, loggedIn, loading, muted]);

  function toggleMute() {
    const next = !muted;

    setMuted(next);
    localStorage.setItem("questguardian_muted", String(next));
    setVisible(false);
  }

  if (!loggedIn || loading) return null;

  // Keep the message bubble inside the screen.
  const bubbleLeft =
    typeof window !== "undefined"
      ? Math.max(
          12,
          Math.min(pos.x - 190, window.innerWidth - 302)
        )
      : 12;

  const bubbleTop =
    typeof window !== "undefined"
      ? pos.y > window.innerHeight / 2
        ? Math.max(12, pos.y - 175)
        : Math.min(pos.y + 100, window.innerHeight - 190)
      : 120;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]">

      {/* Message bubble */}
      {visible && !muted && (
        <div
          className="pointer-events-auto fixed w-[min(290px,calc(100vw-24px))] rounded-2xl border border-[#b99aff]/40 bg-[#171329]/95 p-4 text-white shadow-2xl backdrop-blur-md animate-in fade-in duration-300"
          style={{
            left: bubbleLeft,
            top: bubbleTop,
          }}
          role="status"
          aria-live="polite"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-purple-200">
              ✨ Quest Guardian
            </span>

            <button
              type="button"
              onClick={() => setVisible(false)}
              className="text-white/60 hover:text-white"
              aria-label="Close message"
            >
              ×
            </button>
          </div>

          <p className="whitespace-pre-line text-sm leading-relaxed text-white/90">
            {message}
          </p>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={toggleMute}
              className="text-xs text-white/50 hover:text-purple-200"
            >
              {language === "ja"
                ? "メッセージを停止"
                : "Mute messages"}
            </button>
          </div>
        </div>
      )}

      {/* Magical floating fairy */}
      <button
        type="button"
        onClick={() => {
          if (muted) {
            toggleMute();
            return;
          }

          if (visible) {
            setVisible(false);
          } else {
            showMessage();
          }
        }}
        className="quest-fairy-button fixed pointer-events-auto"
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
        }}
        aria-label="Open Quest Guardian"
        title="Quest Guardian"
      >
        <div className="quest-fairy" aria-hidden="true">
          <span className="quest-wing wing-left-top" />
          <span className="quest-wing wing-right-top" />
          <span className="quest-wing wing-left-bottom" />
          <span className="quest-wing wing-right-bottom" />
          <span className="quest-fairy-core" />
          <span className="quest-fairy-sparkle">✦</span>
        </div>
      </button>
    </div>
  );
}
