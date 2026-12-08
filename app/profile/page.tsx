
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

const pixelPanel =
  "border-4 border-[#aaa5b8] bg-[#302a3d] shadow-[inset_0_0_0_2px_#171421,0_0_0_2px_#171421]";

const statLabel =
  "font-mono text-sm font-bold tracking-wide text-[#bd67f5] sm:text-base";

const statValue =
  "font-mono text-sm text-[#f5f0fa] sm:text-base";

export default function ProfilePage() {
  const { player, equipped } = useGame();
  const { language, t } = useLanguage();

  // Placeholder until SP becomes a real game stat.
  const mana = 70;

  const hpPercentage =
    player.maxHp > 0
      ? Math.min(100, Math.max(0, (player.hp / player.maxHp) * 100))
      : 0;

  return (
    <main className="mx-auto max-w-5xl pb-10 font-mono text-white">
      {/* Main RPG frame */}
      <div className="relative border-[5px] border-[#aaa5b8] bg-[#211d2c] p-3 shadow-[0_0_0_3px_#171421] sm:p-5">

        {/* Decorative top line */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#756b82] pb-3">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#bd67f5]">
              QUESTFORGE
            </p>
            <h1 className="text-xl font-black tracking-wider sm:text-3xl">
              {t("profile.title").toUpperCase()}
            </h1>
          </div>

          <div className="border-2 border-[#aaa5b8] bg-[#393044] px-3 py-2 text-right">
            <p className="text-[9px] text-[#bd67f5]">PLAYER LEVEL</p>
            <p className="text-xl font-bold text-white">
              {player.level}
            </p>
          </div>
        </div>

        {/* Character and status */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.9fr_1.1fr]">

          {/* Character portrait */}
          <section className={`${pixelPanel} p-3`}>
            <div className="mb-2 flex items-center justify-between border-b-2 border-[#756b82] pb-2">
              <span className="text-xs font-bold tracking-widest text-[#bd67f5]">
                CHARACTER
              </span>
              <User size={16} className="text-[#bd67f5]" />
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
              <h2 className="break-words text-xl font-bold tracking-wide text-white sm:text-2xl">
                {player.playerName}
              </h2>
              <p className="mt-1 text-xs text-[#bd67f5]">
                {t("profile.beginner")}
              </p>
            </div>
          </section>

          {/* Player status */}
          <section className="flex flex-col gap-4">

            {/* Main stats */}
            <div className={`${pixelPanel} flex-1 p-4`}>
              <div className="mb-4 border-b-2 border-[#756b82] pb-2">
                <span className="text-xs font-bold tracking-widest text-[#bd67f5]">
                  STATUS
                </span>
              </div>

              <div className="grid grid-cols-[65px_1fr] gap-y-4 sm:grid-cols-[85px_1fr]">
                <span className={statLabel}>LEVEL</span>
                <span className={statValue}>{player.level}</span>

                <span className={statLabel}>HP</span>
                <span className={statValue}>
                  {player.hp}/{player.maxHp}
                </span>

                <span className={statLabel}>SP</span>
                <span className={statValue}>{mana}/100</span>

                <span className={statLabel}>XP</span>
                <span className={statValue}>{player.xp}</span>

                <span className={statLabel}>GOLD</span>
                <span className={statValue}>{player.gold} G</span>
              </div>

              {/* HP bar */}
              <div className="mt-6">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-red-400">
                    <Heart size={14} />
                    {t("common.hp")}
                  </span>
                  <span>{Math.round(hpPercentage)}%</span>
                </div>

                <div className="h-4 border-2 border-[#aaa5b8] bg-[#171421] p-[2px]">
                  <div
                    className="h-full bg-gradient-to-r from-red-800 to-red-400 transition-all"
                    style={{ width: `${hpPercentage}%` }}
                  />
                </div>
              </div>

              {/* SP bar */}
              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-blue-400">
                    <Sparkles size={14} />
                    {t("profile.mana")}
                  </span>
                  <span>{mana}/100</span>
                </div>

                <div className="h-4 border-2 border-[#aaa5b8] bg-[#171421] p-[2px]">
                  <div
                    className="h-full bg-gradient-to-r from-blue-800 to-blue-400"
                    style={{ width: `${mana}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick status */}
            <div className={`${pixelPanel} p-4`}>
              <h3 className="mb-3 border-b-2 border-[#756b82] pb-2 text-xs font-bold tracking-widest text-[#bd67f5]">
                ADVENTURER RECORD
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 bg-[#393044] p-3">
                  <Star className="shrink-0 text-yellow-400" size={19} />
                  <div>
                    <p className="text-[10px] text-gray-400">LEVEL</p>
                    <p className="font-bold">{player.level}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-[#393044] p-3">
                  <Coins className="shrink-0 text-yellow-400" size={19} />
                  <div>
                    <p className="text-[10px] text-gray-400">GOLD</p>
                    <p className="font-bold">{player.gold}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Equipment */}
        <section className={`${pixelPanel} mt-4 p-4`}>
          <div className="mb-4 flex items-center justify-between border-b-2 border-[#756b82] pb-2">
            <h2 className="text-xs font-bold tracking-widest text-[#bd67f5]">
              {t("profile.equipment").toUpperCase()}
            </h2>
            <Shield size={18} className="text-[#bd67f5]" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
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
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex min-w-0 items-center gap-3 border-2 border-[#756b82] bg-[#393044] p-3"
                >
                  <Icon className={item.color} size={22} />
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-widest text-[#bd67f5]">
                      {item.label}
                    </p>
                    <p className="break-words text-sm font-bold text-white">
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
            <h2 className="text-xs font-bold tracking-widest text-[#bd67f5]">
              {t("profile.achievements").toUpperCase()}
            </h2>
            <Trophy size={18} className="text-yellow-400" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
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
            ].map((achievement, index) => {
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
                  <h3 className="text-xs font-bold text-white">
                    {achievement.title}
                  </h3>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <div className="mt-4 flex justify-between border-t-2 border-[#756b82] pt-3 text-[9px] tracking-widest text-[#aaa5b8]">
          <span>QUESTFORGE RPG SYSTEM</span>
          <span>CHARACTER STATUS</span>
        </div>
      </div>
    </main>
  );
}
