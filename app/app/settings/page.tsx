"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { LogOut, Info } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";

// Change this if your login page is at a different path.
const LOGIN_PATH = "/login";

export default function SettingsPage() {
  const router = useRouter();
  const { player, completedQuests } = useGame();
  const { t, language, setLanguage } = useLanguage();

  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [signingOut, setSigningOut] = useState<"" | "this" | "all">("");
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
    ? new Date(user.created_at).toLocaleDateString(language === "ja" ? "ja-JP" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "-";

  async function logOut(scope: "local" | "global") {
    setSigningOut(scope === "local" ? "this" : "all");
    setMessage("");

    const { error } = await supabase.auth.signOut({ scope });

    if (error) {
      setMessage(t("settings.logoutError"));
      setSigningOut("");
      return;
    }

    router.replace(LOGIN_PATH);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl bg-slate-900 p-6 text-white shadow-lg">
        <h1 className="text-4xl font-bold">⚙️ {t("settings.title")}</h1>
        <p className="mt-2 text-gray-300">{t("settings.subtitle")}</p>
      </div>

      {/* Account */}
      <section className="rounded-xl bg-white p-6 shadow">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-900 text-2xl font-bold text-white"
          >
            {name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            {loadingUser ? (
              <p className="text-gray-500">{t("settings.loadingAccount")}</p>
            ) : (
              <>
                <h2 className="truncate text-2xl font-bold text-slate-900">
                  {name}
                </h2>
                <p className="truncate text-gray-500">{email}</p>
              </>
            )}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-gray-50 p-4">
            <dt className="text-sm text-gray-500">{t("common.level")}</dt>
            <dd className="text-xl font-bold text-slate-900">
              {player.level}
            </dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-4">
            <dt className="text-sm text-gray-500">{t("settings.questsCompleted")}</dt>
            <dd className="text-xl font-bold text-slate-900">
              {completedQuests.length}
            </dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-4">
            <dt className="text-sm text-gray-500">{t("settings.memberSince")}</dt>
            <dd className="text-xl font-bold text-slate-900">{joined}</dd>
          </div>
        </dl>
      </section>

      {/* Language */}
      <section className="rounded-xl bg-white p-6 shadow">
        <h2 className="text-xl font-bold text-slate-900">{t("settings.language")}</h2>
        <p className="mt-1 text-sm text-gray-500">{t("settings.languageHelp")}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"}
            className={`rounded-lg border px-4 py-2 font-semibold ${language === "en" ? "border-[#1f6f6b] bg-[#1f6f6b] text-white" : "border-gray-300 text-slate-700 hover:bg-gray-50"}`}>
            🇬🇧 English
          </button>
          <button type="button" onClick={() => setLanguage("ja")} aria-pressed={language === "ja"}
            className={`rounded-lg border px-4 py-2 font-semibold ${language === "ja" ? "border-[#1f6f6b] bg-[#1f6f6b] text-white" : "border-gray-300 text-slate-700 hover:bg-gray-50"}`}>
            🇯🇵 日本語
          </button>
        </div>
      </section>

      {/* Sign out */}
      <section className="rounded-xl bg-white p-6 shadow">
        <div className="mb-4 flex items-center gap-3">
          <LogOut className="text-slate-700" size={24} />
          <h2 className="text-xl font-bold text-slate-900">{t("settings.signOut")}</h2>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => logOut("local")}
            disabled={signingOut !== ""}
            className="w-full rounded-lg bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {signingOut === "this" ? t("settings.loggingOut") : t("nav.logout")}
          </button>

          <button
            type="button"
            onClick={() => logOut("global")}
            disabled={signingOut !== ""}
            className="w-full rounded-lg border border-red-300 px-5 py-3 font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {signingOut === "all"
              ? t("settings.loggingOutEverywhere")
              : t("settings.logoutAll")}
          </button>
        </div>

        {message && (
          <p role="status" className="mt-3 text-sm text-red-600">
            {message}
          </p>
        )}
      </section>

      {/* About */}
      <section className="rounded-xl bg-white p-6 shadow">
        <div className="flex items-center gap-3">
          <Info className="text-slate-700" size={24} />
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t("settings.about")}</h2>
            <p className="text-sm text-gray-500">QuestForge · Version 0.1.0 Last Shot</p>
          </div>
        </div>
      </section>
    </div>
  );
}