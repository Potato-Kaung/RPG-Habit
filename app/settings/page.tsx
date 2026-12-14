"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  Settings,
  LogOut,
  Info,
  Trophy,
  ScrollText,
  Calendar,
  Globe,
  CheckCircle2,
  Sparkles,
  Code2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";

const LOGIN_PATH = "/login";

const DEVELOPER_INFO = {
  name: "Kaung Myat San, 邱 シャオ フォン, Aung Kaung Myat",
  socials: [
    {
      name: "Instagram",
      href: "https://instagram.com/yourhandle",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      ),
    },
    {
      name: "FACEBOOK",
      href: "https://facebook.com/yourpage",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
        </svg>
      ),
    },
    {
      name: "YOUTUBE",
      href: "https://youtube.com/@yourchannel",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      ),
    },
  ],
};

export default function SettingsPage() {
  const router = useRouter();
  const { player, completedQuests } = useGame();
  const { t, language, setLanguage } = useLanguage();

  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      setLoadingUser(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const email = user?.email ?? "";
  const name = email.split("@")[0] || "Adventurer";
  const joined = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(
        language === "ja" ? "ja-JP" : "en-US",
        {
          year: "numeric",
          month: "short",
          day: "numeric",
        }
      )
    : "-";

  async function logOut() {
    setSigningOut(true);
    setMessage("");

    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      setMessage(t("settings.logoutError"));
      setSigningOut(false);
      return;
    }

    router.replace(LOGIN_PATH);
  }

  return (
    <div className="pb-36">
      {/* Main Content Container */}
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8">
        {/* Hero Banner: Luminous Black & Gold */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 p-7 text-white shadow-[0_12px_32px_-8px_rgba(245,158,11,0.28)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-amber-400/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-64 rounded-full bg-yellow-500/15 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              {/* Non-glowing Settings Icon */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                <Settings className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">
                  {t("settings.title")}
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  {t("settings.subtitle")}
                </p>
              </div>
            </div>

            {/* Non-glowing Level Badge */}
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-200 sm:self-auto">
              <Sparkles className="h-3.5 w-3.5 text-slate-300" />
              <span>
                {t("common.level")} {player.level} Adventurer
              </span>
            </div>
          </div>
        </div>

        {/* Main Bento Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Left Column: Adventurer Guild Card (7 cols) */}
          <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:col-span-7">
            <div>
              <div className="flex items-center gap-4">
                {/* Non-glowing M Avatar */}
                <div className="relative shrink-0">
                  <div
                    aria-hidden="true"
                    className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-3xl font-extrabold text-white"
                  >
                    {name.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-2 -right-2 rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-extrabold text-white shadow-xs">
                    Lv.{player.level}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  {loadingUser ? (
                    <p className="text-gray-500">{t("settings.loadingAccount")}</p>
                  ) : (
                    <>
                      <h2 className="truncate text-2xl font-extrabold text-slate-900">
                        {name}
                      </h2>
                      <p className="truncate text-sm text-gray-500">{email}</p>
                    </>
                  )}
                </div>
              </div>

              {/* Stat Tiles */}
              <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <Trophy className="h-4 w-4 shrink-0 text-slate-700" />
                    <span className="truncate">{t("common.level")}</span>
                  </dt>
                  <dd className="mt-2 text-2xl font-extrabold text-slate-900">
                    {player.level}
                  </dd>
                </div>

                <div className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <ScrollText className="h-4 w-4 shrink-0 text-slate-700" />
                    <span className="truncate">{t("settings.questsCompleted")}</span>
                  </dt>
                  <dd className="mt-2 text-2xl font-extrabold text-slate-900">
                    {completedQuests.length}
                  </dd>
                </div>

                <div className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <Calendar className="h-4 w-4 shrink-0 text-slate-700" />
                    <span className="truncate">{t("settings.memberSince")}</span>
                  </dt>
                  <dd className="mt-2 text-lg font-bold text-slate-900">
                    {joined}
                  </dd>
                </div>
              </dl>
            </div>

            {/* About Footer inside Guild Card */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-slate-700" />
                <span className="text-sm font-semibold text-slate-900">
                  {t("settings.about")}
                </span>
              </div>
              <span className="rounded-md bg-white px-2.5 py-1 font-mono text-xs font-medium text-gray-600 shadow-xs">
                QuestForge · v0.1.0 Last Shot
              </span>
            </div>
          </section>

          {/* Right Column: Controls (5 cols) */}
          <div className="flex min-w-0 flex-col justify-between gap-6 md:col-span-5">
            {/* Language Card */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-slate-700">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t("settings.language")}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {t("settings.languageHelp")}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  aria-pressed={language === "en"}
                  className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-semibold transition active:scale-[0.98] ${
                    language === "en"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-gray-200 text-slate-700 hover:bg-gray-50"
                  }`}
                >
                  <span>🇬🇧 English</span>
                  {language === "en" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setLanguage("ja")}
                  aria-pressed={language === "ja"}
                  className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-semibold transition active:scale-[0.98] ${
                    language === "ja"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-gray-200 text-slate-700 hover:bg-gray-50"
                  }`}
                >
                  <span>🇯🇵 日本語</span>
                  {language === "ja" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
                  )}
                </button>
              </div>
            </section>

            {/* Compact Sign Out Card */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                    <LogOut className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {t("settings.signOut")}
                    </h2>
                    <p className="text-xs text-gray-500">QuestForge</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={logOut}
                  disabled={signingOut}
                  className="shrink-0 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {signingOut ? t("settings.loggingOut") : t("nav.logout")}
                </button>
              </div>

              {message && (
                <p role="status" className="mt-3 text-xs font-medium text-red-600">
                  {message}
                </p>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Full-Screen Bottom Footer (Instagram-Style Centered Links + Bottom Edge) */}
      <footer className="fixed inset-x-0 bottom-0 z-40 w-full overflow-hidden border-t border-amber-500/30 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 px-6 py-4 text-white shadow-[0_-10px_28px_-8px_rgba(245,158,11,0.25)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 right-10 h-36 w-72 rounded-full bg-amber-400/25 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 text-center">
          {/* Top Row: Social Links (Instagram-style centered horizontal links) */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {DEVELOPER_INFO.socials.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-amber-300"
              >
                <span className="text-amber-400">{social.icon}</span>
                <span>{social.name}</span>
              </a>
            ))}
          </div>

          {/* Bottom Row: Developer Credits & Copyright */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <Code2 className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Crafted by{" "}
              <strong className="font-semibold text-amber-200">
                {DEVELOPER_INFO.name}
              </strong>
            </span>
            <span className="text-slate-600">•</span>
            <span>© 2026 QuestForge</span>
          </div>
        </div>
      </footer>
    </div>
  );
}