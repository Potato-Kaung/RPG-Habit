
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 2200);

    const removeTimer = setTimeout(() => {
      setVisible(false);
    }, 2900);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#111923] transition-all duration-700 ease-in-out ${
        exiting
          ? "opacity-0 scale-105 pointer-events-none"
          : "opacity-100 scale-100"
      }`}
    >
      {/* Background atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#293747_0%,#17212b_55%,#0d141d_100%)]" />

      <div className="absolute inset-0 opacity-20 bg-[linear-gradient(90deg,transparent_49%,#d5ae5d_50%,transparent_51%)] bg-[length:40px_40px]" />

      {/* Logo */}
      <div className="relative z-10 animate-[logoReveal_1s_ease-out_both]">
        <Image
          src="/images/background/logo.png"
          alt="QuestForge"
          width={700}
          height={220}
          priority
          className="h-auto w-[85vw] max-w-[520px] object-contain drop-shadow-[0_0_25px_rgba(222,177,91,0.35)]"
        />
      </div>

      {/* Loading section */}
      <div className="relative z-10 mt-12 w-[260px] max-w-[75vw]">

        <div className="mb-3 flex items-center justify-between font-mono text-[10px] tracking-[0.25em] text-[#d8b66f]">
          <span>LOADING ADVENTURE</span>
          <span className="animate-pulse">✦</span>
        </div>

        {/* Metallic loading frame */}
        <div className="relative h-5 overflow-hidden border-2 border-[#9e783b] bg-[#101820] p-[3px] shadow-[0_0_15px_rgba(214,166,76,0.15)]">

          {/* Segmented progress */}
          <div className="flex h-full gap-[3px]">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((item) => (
              <div
                key={item}
                className="h-full flex-1 animate-[segmentFill_1.8s_ease-in-out_infinite]"
                style={{
                  animationDelay: `${item * 0.12}s`,
                }}
              >
                <div className="h-full bg-gradient-to-b from-[#ffe6a0] via-[#d7a747] to-[#8e5e25]" />
              </div>
            ))}
          </div>

          {/* Moving shine */}
          <div className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-[shimmer_1.4s_linear_infinite]" />
        </div>

        <div className="mt-3 text-center font-mono text-[10px] tracking-[0.3em] text-[#9baab5]">
          PREPARING YOUR WORLD...
        </div>
      </div>

      <div className="absolute bottom-10 z-10 font-mono text-[9px] tracking-[0.35em] text-[#687987]">
        QUESTFORGE • YOUR ADVENTURE BEGINS
      </div>

      <style jsx>{`
        @keyframes logoReveal {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.88);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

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
      `}</style>
    </div>
  );
}
