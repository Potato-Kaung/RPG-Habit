
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alegreya } from "next/font/google";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "../context/LanguageContext";

const display = Alegreya({ subsets: ["latin"], weight: ["600", "700"] });

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        router.replace("/dashboard");
      } else {
        setCheckingSession(false);
      }
    };

    checkSession();
  }, [router]);

  async function handleAuth() {
    setLoading(true);
    setMessage("");

    try {
      if (!email.trim() || password.length < 6) {
        throw new Error(t("auth.validationLogin"));
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      if (!data.session) {
        setMessage(t("auth.noSession"));
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : t("auth.genericError")
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    void handleAuth();
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f2]">
        <p className="text-[#5b6770]">{t("login.checking")}</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f5f2] px-5 py-12 flex items-center justify-center text-[#17212b]">

      <div className="w-full max-w-md">

        {/* Brand */}
        <div className="mb-8 text-center">
          <Link href="/" className={`${display.className} text-3xl font-bold`}>
            QuestForge
          </Link>

          <p className="mt-2 text-sm text-[#5b6770]">
            {t("login.brandLine")}
          </p>
        </div>

        {/* Login Card */}
        <div className="overflow-hidden rounded-xl border border-[#d8dcd7] bg-white shadow-sm">

          {/* Header */}
          <div className="border-l-[5px] border-[#c9952e] bg-[#17212b] px-7 py-8 text-white">

            <h1 className={`${display.className} text-4xl font-bold`}>
              {t("login.title")}
            </h1>

            <p className="mt-3 text-[#cbd3dc] leading-relaxed">
              {t("login.description")}
            </p>

          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5 p-7">

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#17212b]"
              >
                {t("common.email")}
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("login.emailPlaceholder")}
                required
                className="w-full rounded-lg border border-[#d8dcd7] bg-[#f8faf8] px-4 py-3 text-[#17212b] outline-none transition focus:border-[#1f6f6b] focus:ring-2 focus:ring-[#1f6f6b]/20"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">

                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-[#17212b]"
                >
                  {t("common.password")}
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-[#1f6f6b] hover:underline"
                >
                  {t("login.forgot")}
                </Link>

              </div>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("login.passwordPlaceholder")}
                required
                className="w-full rounded-lg border border-[#d8dcd7] bg-[#f8faf8] px-4 py-3 text-[#17212b] outline-none transition focus:border-[#1f6f6b] focus:ring-2 focus:ring-[#1f6f6b]/20"
              />
            </div>

            {message && (
              <p
                role="status"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {message}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading || !email.trim() || password.length < 6}
              className="w-full rounded-lg border-l-[4px] border-[#c9952e] bg-[#17212b] px-5 py-3.5 font-semibold text-white transition hover:bg-[#263746] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? t("login.submitting") : t("login.submit")}
            </button>

          </form>

        </div>

        {/* Signup */}
        <p className="mt-6 text-center text-sm text-[#5b6770]">
          {t("login.newPlayer")}{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#1f6f6b] hover:underline"
          >
            {t("login.createAccount")}
          </Link>
        </p>

        {/* Back */}
        <Link
          href="/"
          className="mt-4 block text-center text-sm text-[#5b6770] transition hover:text-[#17212b] hover:underline"
        >
          {t("common.backHome")}
        </Link>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-[#89939a]">
          {t("login.footer")}
        </p>

      </div>
    </main>
  );
}
