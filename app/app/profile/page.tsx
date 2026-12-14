
"use client";

import {
  Heart,
  Shield,
  Sword,
  Gem,
  Footprints,
  Trophy,
  Flame,
  BookOpen,
  Sparkles,
  Coins,
  Star,
  User,
} from "lucide-react";

import Image from "next/image";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import { getLocalizedGearName } from "@/lib/shopItems";
import type { ReactNode } from "react";

const pixelPanel =
  "border-4 border-[#aaa5b8] bg-[#302a3d] shadow-[inset_0_0_0_2px_#171421,0_0_0_2px_#171421]";

export default function ProfilePage() {
  const { player, equipped } = useGame();
  const { language, t } = useLanguage();

  // Placeholder until SP becomes a real game stat.
  const mana = 100;

  const hpPercentage =
    player.maxHp > 0
      ? Math.min(
          100,
          Math.max(0, (player.hp / player.maxHp) * 100)
        )
      : 0;
type RpgMeterProps = {
  label: string;
  value: number;
  max: number;
  icon: ReactNode;
  variant: "hp" | "xp";
};

function RpgMeter({
  label,
  value,
  max,
  icon,
  variant,
}: RpgMeterProps) {
  const safeMax = Math.max(1, max);
  const safeValue = Math.min(safeMax, Math.max(0, value));

  const filledSegments = Math.round(
    (safeValue / safeMax) * 20
  );

  const activeColor =
    variant === "hp"
      ? "border-[#ffaaa3] bg-gradient-to-b from-[#ff817c] via-[#df334d] to-[#94172f]"
      : "border-[#a4edff] bg-gradient-to-b from-[#a4faff] via-[#35bfe9] to-[#1766b8]";

  const labelColor =
    variant === "hp" ? "text-red-300" : "text-cyan-300";

  return (
    <div className="space-y-2">
      {/* Meter label */}
      <div className="flex items-center justify-between">
        <div
          className={`flex items-center gap-2 text-lg font-bold ${labelColor}`}
        >
          {icon}
          <span>{label}</span>
        </div>

        <span className="text-lg font-bold tracking-wider text-white">
          {safeValue} / {safeMax}
        </span>
      </div>

      {/* Metallic meter frame */}
      <div className="border-2 border-[#c2b18d] bg-[#6d604c] p-[3px] shadow-[0_0_0_2px_#100d18,0_3px_0_2px_#100d18]">
        <div className="flex gap-[3px] border border-[#51465d] bg-[#100d18] p-[4px]">
          {Array.from({ length: 20 }, (_, index) => {
            const filled = index < filledSegments;

            return (
              <div
                key={index}
                className={`h-4 min-w-0 flex-1 border ${
                  filled
                    ? activeColor
                    : "border-[#393141] bg-[#211b2a]"
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
  // Pixel RPG font with Japanese system-font fallback.
  const bodyFont = {
    fontFamily:
      'var(--font-rpg-pixel), "Yu Gothic", "Meiryo", monospace',
  };

  const headingFont = {
    fontFamily:
      'var(--font-rpg-display), "Yu Gothic", "Meiryo", monospace',
  };

  const gear = [
    {
      name: getLocalizedGearName("weapon", equipped.weapon, language),
      label: "WEAPON",
      icon: Sword,
      color: "text-red-400",
    },
    {
      name: getLocalizedGearName("shield", equipped.shield, language),
      label: "ARMOR",
      icon: Shield,
      color: "text-blue-400",
    },
    {
      name: getLocalizedGearName("accessory", equipped.accessory, language),
      label: "ACCESSORY",
      icon: Gem,
      color: "text-purple-400",
    },
    {
      name: getLocalizedGearName("boots", equipped.boots, language),
      label: "BOOTS",
      icon: Footprints,
      color: "text-emerald-400",
    },
  ];

  const achievements = [
    {
      icon: Trophy,
      title: t("profile.firstQuest"),
      color: "text-yellow-400",
    },
    {
      icon: Flame,
      title: t("profile.streak"),
      color: "text-orange-400",
    },
    {
      icon: BookOpen,
      title: t("profile.studyMaster"),
      color: "text-blue-400",
    },
  ];

  return (
    <main
      className="mx-auto max-w-5xl pb-10 text-white"
      style={bodyFont}
    >
      {/* Main RPG frame */}
      <div className="relative border-[5px] border-[#aaa5b8] bg-[#211d2c] p-3 shadow-[0_0_0_3px_#171421] sm:p-5">

        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#756b82] pb-3">
          <div>
            <p
              className="mb-2 text-[10px] tracking-[0.3em] text-[#bd67f5]"
              style={headingFont}
            >
              QUESTFORGE
            </p>

            <h1
              className="text-xl font-bold tracking-wider sm:text-2xl"
              style={headingFont}
            >
              {t("profile.title")}
            </h1>
          </div>

          <div className="border-2 border-[#aaa5b8] bg-[#393044] px-3 py-2 text-right">
            <p
              className="text-[9px] text-[#bd67f5]"
              style={headingFont}
            >
              PLAYER LEVEL
            </p>

            <p className="text-3xl font-bold text-white">
              {player.level}
            </p>
          </div>
        </div>

        {/* Character and status */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.9fr_1.1fr]">

          {/* Character portrait */}
          <section className={`${pixelPanel} p-3`}>
            <div className="mb-2 flex items-center justify-between border-b-2 border-[#756b82] pb-2">
              <span
                className="text-xs font-bold tracking-widest text-[#bd67f5]"
                style={headingFont}
              >
                CHARACTER
              </span>

              <User size={17} className="text-[#bd67f5]" />
            </div>

            <div className="relative mx-auto flex min-h-[280px] items-center justify-center overflow-hidden bg-[#393044] sm:min-h-[350px]">
              <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(#aaa5b8_1px,transparent_1px),linear-gradient(90deg,#aaa5b8_1px,transparent_1px)] [background-size:20px_20px]" />

              <Image
                src="/images/char_img.png"
                alt={t("profile.heroAlt")}
                width={320}
                height={380}
                priority
                className="relative z-10 h-auto max-h-[340px] w-auto max-w-full object-contain pixelated"
              />
            </div>

            <div className="mt-3 border-2 border-[#756b82] bg-[#211d2c] p-3 text-center">
              <h2 className="break-words text-2xl font-bold tracking-wide text-white sm:text-3xl">
                {player.playerName}
              </h2>

              <p className="mt-1 text-base text-[#bd67f5]">
                {t("profile.beginner")}
              </p>
            </div>
          </section>

          {/* Player status */}
          <section className="flex flex-col gap-4">

            {/* Main stats */}
            <div className={`${pixelPanel} flex-1 p-4`}>
              <div className="mb-4 border-b-2 border-[#756b82] pb-2">
                <h2
                  className="text-xs font-bold tracking-widest text-[#bd67f5]"
                  style={headingFont}
                >
                  STATUS
                </h2>
              </div>

              <div className="grid grid-cols-[65px_1fr] gap-y-4 sm:grid-cols-[85px_1fr]">
                <span className="text-xl text-[#bd67f5]">LEVEL</span>
                <span className="text-xl text-white">{player.level}</span>

                <span className="text-xl text-[#bd67f5]">HP</span>
                <span className="text-xl text-white">
                  {player.hp}/{player.maxHp}
                </span>

                <span className="text-xl text-[#bd67f5]">SP</span>
                <span className="text-xl text-white">{mana}/100</span>

                <span className="text-xl text-[#bd67f5]">XP</span>
                <span className="text-xl text-white">{player.xp}</span>

                <span className="text-xl text-[#bd67f5]">GOLD</span>
                <span className="text-xl text-white">{player.gold} G</span>
              </div>

              {/* HP - original numeric display */}
              
{/* HP - Pixel RPG Health Bar */}
<div className="mt-6">
  <div className="mb-2 flex items-center justify-between text-xl">
    <div className="flex items-center gap-2 text-red-300">
      <Heart className="text-red-400" size={20} />
      {t("common.hp")}
    </div>

    <span className="font-bold text-white">
      {player.hp}/{player.maxHp}
    </span>
  </div>

  <div
    role="progressbar"
    aria-label="HP"
    aria-valuenow={player.hp}
    aria-valuemin={0}
    aria-valuemax={player.maxHp}
    className="border-2 border-[#b8a77f] bg-[#171421] p-[4px] shadow-[0_0_0_2px_#100d18]"
  >
    <div className="flex h-5 gap-[3px]">
      {Array.from({ length: 20 }, (_, index) => {
        const filled =
          index < Math.ceil((hpPercentage / 100) * 20);

        return (
          <div
            key={index}
            className={`min-w-0 flex-1 border ${
              filled
                ? "border-t-[#ffaaa3] border-l-[#ffaaa3] border-b-[#94172f] border-r-[#94172f] bg-gradient-to-b from-[#ff7777] to-[#c51f45]"
                : "border-[#393141] bg-[#24202d]"
            }`}
          />
        );
      })}
    </div>
  </div>
</div>

{/* SP - Pixel RPG Mana Bar */}
<div className="mt-5">
  <div className="mb-2 flex items-center justify-between text-xl">
    <div className="flex items-center gap-2 text-blue-300">
      <Sparkles className="text-blue-400" size={20} />
      {t("profile.mana")}
    </div>

    <span className="font-bold text-white">
      {mana}/100
    </span>
  </div>

  <div
    role="progressbar"
    aria-label="SP"
    aria-valuenow={mana}
    aria-valuemin={0}
    aria-valuemax={100}
    className="border-2 border-[#b8a77f] bg-[#171421] p-[4px] shadow-[0_0_0_2px_#100d18]"
  >
    <div className="flex h-5 gap-[3px]">
      {Array.from({ length: 20 }, (_, index) => {
        const filled =
          index < Math.ceil((mana / 100) * 20);

        return (
          <div
            key={index}
            className={`min-w-0 flex-1 border ${
              filled
                ? "border-t-[#a4edff] border-l-[#a4edff] border-b-[#1766b8] border-r-[#1766b8] bg-gradient-to-b from-[#75eaff] to-[#2589dc]"
                : "border-[#393141] bg-[#24202d]"
            }`}
          />
        );
      })}
    </div>
  </div>
</div>
</div>


            {/* Quick status */}
            <div className={`${pixelPanel} p-4`}>
              <h3
                className="mb-3 border-b-2 border-[#756b82] pb-2 text-xs font-bold tracking-widest text-[#bd67f5]"
                style={headingFont}
              >
                ADVENTURER RECORD
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 bg-[#393044] p-3">
                  <Star className="shrink-0 text-yellow-400" size={19} />

                  <div>
                    <p className="text-sm text-gray-400">LEVEL</p>
                    <p className="text-xl font-bold">{player.level}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-[#393044] p-3">
                  <Coins className="shrink-0 text-yellow-400" size={19} />

                  <div>
                    <p className="text-sm text-gray-400">GOLD</p>
                    <p className="text-xl font-bold">{player.gold}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Equipment */}
        <section className={`${pixelPanel} mt-4 p-4`}>
          <div className="mb-4 flex items-center justify-between border-b-2 border-[#756b82] pb-2">
            <h2
              className="text-xs font-bold tracking-widest text-[#bd67f5]"
              style={headingFont}
            >
              {t("profile.equipment").toUpperCase()}
            </h2>

            <Shield size={18} className="text-[#bd67f5]" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {gear.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex min-w-0 items-center gap-3 border-2 border-[#756b82] bg-[#393044] p-3"
                >
                  <Icon className={item.color} size={22} />

                  <div className="min-w-0">
                    <p
                      className="text-[10px] tracking-widest text-[#bd67f5]"
                      style={headingFont}
                    >
                      {item.label}
                    </p>

                    <p className="break-words text-lg font-bold text-white">
                      {item.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Achievements */}
        <section className={`${pixelPanel} mt-4 p-4`}>
          <div className="mb-4 flex items-center justify-between border-b-2 border-[#756b82] pb-2">
            <h2
              className="text-xs font-bold tracking-widest text-[#bd67f5]"
              style={headingFont}
            >
              {t("profile.achievements").toUpperCase()}
            </h2>

            <Trophy size={18} className="text-yellow-400" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {achievements.map((achievement, index) => {
              const Icon = achievement.icon;

              return (
                <div
                  key={index}
                  className="border-2 border-[#756b82] bg-[#393044] p-4 text-center"
                >
                  <Icon
                    size={27}
                    className={`mx-auto mb-3 ${achievement.color}`}
                  />

                  <h3 className="text-base font-bold text-white">
                    {achievement.title}
                  </h3>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <div className="mt-4 flex justify-between border-t-2 border-[#756b82] pt-3 text-xs tracking-widest text-[#aaa5b8]">
          <span>QUESTFORGE RPG SYSTEM</span>
          <span>CHARACTER STATUS</span>
        </div>
      </div>
    </main>
  );
}
