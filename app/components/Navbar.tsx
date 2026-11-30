"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Coins, Menu, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useGame } from "../context/GameContext";

const MEMBER_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/quests", label: "Quests" },
  { href: "/shop", label: "Shop" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { player } = useGame();

  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  // One gold bar that slides to whichever tab is active.
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
  } | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setLoggedIn(!!session);
      setChecking(false);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    function measure() {
      const active = tabsRef.current?.querySelector<HTMLElement>(
        '[aria-current="page"]'
      );
      setIndicator(
        active ? { left: active.offsetLeft, width: active.offsetWidth } : null
      );
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [pathname, loggedIn, checking]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setMenuOpen(false);
    setLoggedIn(false);
    router.replace("/login");
    router.refresh();
  }

  const links = [
    { href: "/", label: "Home" },
    ...(!checking && loggedIn ? MEMBER_LINKS : []),
  ];

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  const gold = (
    <div
      className="flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-sm font-semibold text-[#e4b155]"
      aria-label={`${player.gold} gold`}
    >
      <Coins className="h-4 w-4" aria-hidden="true" />
      <span>{player.gold}</span>
    </div>
  );

  return (
    <nav className="border-b-2 border-gold bg-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-2xl font-bold">
          QuestForge
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-7 md:flex">
          <div ref={tabsRef} className="relative flex items-center gap-7">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`py-1 text-sm font-medium transition-colors duration-300 ${
                  isActive(link.href)
                    ? "text-white"
                    : "text-[#b9c1c7] hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {indicator && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-0.5 bg-gold transition-[transform,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  width: indicator.width,
                  transform: `translateX(${indicator.left}px)`,
                }}
              />
            )}
          </div>

          {!checking && loggedIn && (
            <>
              {gold}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
              >
                Log out
              </button>
            </>
          )}

          {!checking && !loggedIn && (
            <Link
              href="/login"
              className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:bg-[#d9a43a]"
            >
              Log in
            </Link>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="rounded-md p-2 transition hover:bg-white/10 md:hidden"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        inert={!menuOpen}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none md:hidden ${
          menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col gap-1 border-t border-white/10 px-6 py-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`rounded-md px-3 py-3 font-medium ${
                  isActive(link.href)
                    ? "bg-white/10 text-white"
                    : "text-[#b9c1c7] hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {!checking && loggedIn && (
              <div className="mt-3 flex items-center justify-between">
                {gold}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
                >
                  Log out
                </button>
              </div>
            )}

            {!checking && !loggedIn && (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-3 rounded-md bg-gold px-4 py-3 text-center font-semibold text-ink"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}