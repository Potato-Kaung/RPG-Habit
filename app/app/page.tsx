"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alegreya } from "next/font/google";
import { supabase } from "@/lib/supabase";
import { useGame } from "./context/GameContext";

const display = Alegreya({ subsets: ["latin"], weight: ["600", "700"] });

const MAX_ACTIVE_QUESTS = 5;

type Visitor = { meta: Record<string, unknown> } | null;

// Show the player's name, never the email. Looks at the player record first,
// then at the name saved on the account at signup.
function pickName(player: unknown, meta: Record<string, unknown>) {
  const p = (player ?? {}) as Record<string, unknown>;
  const candidates = [
    p.name,
    p.username,
    p.playerName,
    p.displayName,
    meta.username,
    meta.name,
    meta.full_name,
    meta.display_name,
  ];
  const found = candidates.find(
    (value): value is string => typeof value === "string" && value.trim() !== ""
  );
  return found ? found.trim() : "adventurer";
}

export default function HomePage() {
  const { player, activeQuests, loading } = useGame();

  const [visitor, setVisitor] = useState<Visitor>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    function fromSession(
      meta?: Record<string, unknown> | null,
      signedIn?: boolean
    ): Visitor {
      return signedIn ? { meta: meta ?? {} } : null;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setVisitor(fromSession(data.session?.user.user_metadata, !!data.session));
      setChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setVisitor(fromSession(session?.user.user_metadata, !!session));
      setChecking(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Reserve the space so the logged-out buttons never flash for a logged-in user.
  if (checking) {
    return <div className="min-h-[60vh]" aria-hidden="true" />;
  }

  if (visitor) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center text-[#17212b]">
        <p className="text-[#5b6770]">Welcome back, {pickName(player, visitor.meta)}</p>

        <h1 className={`${display.className} mt-2 text-5xl font-bold`}>
          Your adventure continues
        </h1>

        {!loading && (
          <p className="mt-4 text-[#5b6770]">
            Level {player.level}, with {activeQuests.length} of{" "}
            {MAX_ACTIVE_QUESTS} quest slots in use.
          </p>
        )}

        <Link
          href="/quests"
          className="mt-8 rounded-md bg-[#17212b] px-6 py-3 font-semibold text-white transition hover:bg-[#2a3846]"
        >
          Continue your quests
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center text-[#17212b]">
      <h1 className={`${display.className} text-5xl font-bold`}>
        Turn habits into quests
      </h1>

      <p className="mt-3 max-w-md text-[#5b6770]">
        Earn XP for the things you actually do, and get new quests that follow
        your own history.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/login"
          className="rounded-md bg-[#17212b] px-6 py-3 font-semibold text-white transition hover:bg-[#2a3846]"
        >
          Log in
        </Link>

        <Link
          href="/signup"
          className="rounded-md border border-[#c3c9c4] bg-white px-6 py-3 font-semibold transition hover:bg-[#eef0ec]"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}