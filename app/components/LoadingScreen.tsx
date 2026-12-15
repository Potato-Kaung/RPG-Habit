
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!logoLoaded) return;

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 1500);

    const removeTimer = setTimeout(() => {
      setVisible(false);
    }, 2200);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [logoLoaded]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#111923] transition-all duration-700 ease-in-out ${
        exiting
          ? "opacity-0 scale-105 pointer-events-none"
          : "opacity-100 scale-100"
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#293747_0%,#17212b_55%,#0d141d_100%)]" />

      {/* Logo */}
      <div className="relative z-10 flex min-h-[120px] w-full items-center justify-center">
  {!logoLoaded && !logoError && (
    <div className="font-mono text-xs tracking-[0.25em] text-[#d8b66f] animate-pulse">
      SUMMONING QUESTFORGE...
    </div>
  )}

  {logoError && (
    <div className="font-display text-3xl font-bold text-[#e4b75e] animate-[logoFloat_3.5s_ease-in-out_infinite]">
      QUESTFORGE
    </div>
  )}

  <Image
    src="/images/background/logo.png"
    alt="QuestForge"
    width={700}
    height={220}
    priority
    onLoad={() => setLogoLoaded(true)}
    onError={() => {
      setLogoError(true);
      setLogoLoaded(true);
    }}
    className={`absolute h-auto w-[85vw] max-w-[520px] object-contain drop-shadow-[0_0_25px_rgba(222,177,91,0.35)] transition-opacity duration-700 ${
      logoLoaded
        ? "opacity-100 animate-[logoFloat_3.5s_ease-in-out_infinite]"
        : "opacity-0"
    }`}
  />
</div>

      {/* Loading bar */}
      <div className="relative z-10 mt-12 w-[260px] max-w-[75vw]">
        <div className="mb-3 flex justify-between font-mono text-[10px] tracking-[0.25em] text-[#d8b66f]">
          <span>LOADING ADVENTURE</span>
          <span className="animate-pulse">✦</span>
        </div>

        <div className="relative h-5 overflow-hidden border-2 border-[#9e783b] bg-[#101820] p-[3px] shadow-[0_0_15px_rgba(214,166,76,0.15)]">
          <div className="flex h-full gap-[3px]">
            {Array.from({ length: 12 }).map((_, index) => (
              <div
                key={index}
                className="h-full flex-1 animate-[segmentFill_1.8s_ease-in-out_infinite]"
                style={{ animationDelay: `${index * 0.12}s` }}
              >
                <div className="h-full bg-gradient-to-b from-[#ffe6a0] via-[#d7a747] to-[#8e5e25]" />
              </div>
            ))}
          </div>

          <div className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-[shimmer_1.4s_linear_infinite]" />
        </div>

        <div className="mt-3 text-center font-mono text-[10px] tracking-[0.3em] text-[#9baab5]">
          {logoLoaded ? "PREPARING YOUR WORLD..." : "LOADING GAME ASSETS..."}
        </div>
      </div>

      <div className="absolute bottom-10 z-10 font-mono text-[9px] tracking-[0.35em] text-[#687987]">
        QUESTFORGE • YOUR ADVENTURE BEGINS
      </div>

      <style jsx>{`
        @keyframes segmentFill {
          0%, 100% {
            opacity: 0.35;
            filter: brightness(0.7);
          }
          50% {
            opacity: 1;
            filter: brightness(1.4);
          }
        }

        @keyframes shimmer {
          from {
            transform: translateX(-50px);
          }
          to {
            transform: translateX(300px);
          }
        }
          @keyframes logoFloat {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-12px);
  }
}
      `}</style>
    </div>
  );
}
