
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alegreya } from "next/font/google";
import { supabase } from "@/lib/supabase";

const display = Alegreya({ subsets: ["latin"], weight: ["600", "700"] });

export default function SignupPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    setLoading(true);
    setMessage("");

    try {
      if (!username.trim() || !email.trim() || password.length < 6) {
        throw new Error(
          "Please enter a username, valid email, and password of at least 6 characters."
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            username: username.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
      } else {
        setMessage(
          "Account created! Please check your email to confirm your account, then log in."
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    void handleSignup();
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
            Begin your journey.
          </p>
        </div>

        {/* Signup Card */}
        <div className="overflow-hidden rounded-xl border border-[#d8dcd7] bg-white shadow-sm">

          {/* Header */}
          <div className="border-l-[5px] border-[#c9952e] bg-[#17212b] px-7 py-8 text-white">

            <h1 className={`${display.className} text-4xl font-bold`}>
              Create your account
            </h1>

            <p className="mt-3 leading-relaxed text-[#cbd3dc]">
              Forge new habits, complete quests, earn rewards,
              and begin your adventure with QuestForge.
            </p>

          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-7"
          >

            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-semibold text-[#17212b]"
              >
                Username
              </label>

              <input
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose your player name"
                required
                className="w-full rounded-lg border border-[#d8dcd7] bg-[#f8faf8] px-4 py-3 text-[#17212b] outline-none transition focus:border-[#1f6f6b] focus:ring-2 focus:ring-[#1f6f6b]/20"
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#17212b]"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full rounded-lg border border-[#d8dcd7] bg-[#f8faf8] px-4 py-3 text-[#17212b] outline-none transition focus:border-[#1f6f6b] focus:ring-2 focus:ring-[#1f6f6b]/20"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-[#17212b]"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                className="w-full rounded-lg border border-[#d8dcd7] bg-[#f8faf8] px-4 py-3 text-[#17212b] outline-none transition focus:border-[#1f6f6b] focus:ring-2 focus:ring-[#1f6f6b]/20"
              />
            </div>

            {/* Message */}
            {message && (
              <p
                role="status"
                className="rounded-lg border border-[#d8dcd7] bg-[#f3f5f2] p-3 text-sm text-[#17212b]"
              >
                {message}
              </p>
            )}

            {/* Signup Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg border-l-[4px] border-[#c9952e] bg-[#17212b] px-5 py-3.5 font-semibold text-white transition hover:bg-[#263746] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Creating your character..." : "Create Account"}
            </button>

          </form>

        </div>

        {/* Login Link */}
        <p className="mt-6 text-center text-sm text-[#5b6770]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1f6f6b] hover:underline"
          >
            Log in
          </Link>
        </p>

        {/* Back */}
        <Link
          href="/"
          className="mt-4 block text-center text-sm text-[#5b6770] transition hover:text-[#17212b] hover:underline"
        >
          ← Back to home
        </Link>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-[#89939a]">
          Forge your habits. Level up your life.
        </p>

      </div>
    </main>
  );
}
