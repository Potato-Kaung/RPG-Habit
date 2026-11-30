"use client";

import { useEffect, useState } from "react";

const KEY = "questforge:questTimers";
const EVENT = "questforge:timers-changed";

type Timer = { endsAt: number; durationMs: number };
type TimerMap = Record<string, Timer>;

const norm = (title: string) => title.toLowerCase().trim();

function readTimers(): TimerMap {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as TimerMap;
  } catch {
    return {};
  }
}

function writeTimers(map: TimerMap) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Start a countdown for a quest. Call it right after the quest is added. */
export function saveQuestTimer(title: string, minutes: number) {
  const durationMs = Math.max(1, Math.round(minutes)) * 60_000;
  const map = readTimers();
  map[norm(title)] = { endsAt: Date.now() + durationMs, durationMs };
  writeTimers(map);
}

/** Remove a quest's countdown (when it is completed, or a new quest reuses the title). */
export function clearQuestTimer(title: string) {
  const map = readTimers();
  if (map[norm(title)]) {
    delete map[norm(title)];
    writeTimers(map);
  }
}

function format(ms: number) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Live countdown. Renders nothing if the quest has no timer. */
export function QuestTimer({ title }: { title: string }) {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const load = () => setTimer(readTimers()[norm(title)] ?? null);
    load();
    window.addEventListener(EVENT, load);
    return () => window.removeEventListener(EVENT, load);
  }, [title]);

  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer]);

  if (!timer) return null;

  const remaining = Math.max(0, timer.endsAt - now);
  const done = remaining === 0;
  const progress = Math.min(100, ((timer.durationMs - remaining) / timer.durationMs) * 100);

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between text-sm">
        <span className={done ? "font-semibold text-red-600" : "text-slate-600"}>
          {done ? "⏰ Time's up!" : "⏱ Time left"}
        </span>
        <span
          className={`font-mono font-bold tabular-nums ${
            done ? "text-red-600" : "text-slate-900"
          }`}
        >
          {format(remaining)}
        </span>
      </div>

      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-2 rounded-full transition-[width] duration-1000 ease-linear ${
            done ? "bg-red-500" : "bg-purple-500"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
