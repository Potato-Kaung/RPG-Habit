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
} from "lucide-react";

import Image from "next/image";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import { getLocalizedGearName } from "@/lib/shopItems";

export default function ProfilePage() {
  const { player, equipped } = useGame();
  const { language, t } = useLanguage();

  // Mana isn't part of the core game system yet — kept as a static
  // placeholder until that feature actually exists.
  const mana = 70;

  return (
    <div>
      {/* Header */}
      <div className="mb-8 rounded-xl bg-slate-900 p-6 text-white shadow-lg">
        <h1 className="text-4xl font-bold">{t("profile.title")}</h1>
        <p className="mt-2 text-gray-300">{t("profile.subtitle")}</p>
      </div>

      <div className="rounded-xl bg-white p-8 shadow-lg">
        {/* Character */}
        <div className="flex flex-col items-center">
          <div className="flex h-40 w-40 items-center justify-center rounded-xl border-4 border-slate-700 bg-slate-200">
            <Image
              src="/images/char_img.png"
              alt={t("profile.heroAlt")}
              width={180}
              height={180}
              className="pixelated"
            />
          </div>

          <h2 className="mt-5 text-3xl font-bold">{player.playerName}</h2>
          <p className="text-gray-500">{t("profile.beginner")}</p>

          <div className="mt-3 rounded-full bg-blue-600 px-5 py-2 font-bold text-white">
            {t("quests.level", { level: player.level })}
          </div>
        </div>

        {/* HP */}
        <div className="mt-10">
          <div className="mb-2 flex justify-between">
            <div className="flex items-center gap-2">
              <Heart className="text-red-500" />
              {t("common.hp")}
            </div>
            <span>
              {player.hp}/{player.maxHp}
            </span>
          </div>

          <div className="h-5 rounded-full bg-gray-300">
            <div
              className="h-5 rounded-full bg-red-500 transition-all"
              style={{
                width: `${Math.min(100, Math.round((player.hp / player.maxHp) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Mana */}
        <div className="mt-6">
          <div className="mb-2 flex justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="text-blue-500" />
              {t("profile.mana")}
            </div>
            <span>{mana}/100</span>
          </div>

          <div className="h-5 rounded-full bg-gray-300">
            <div
              className="h-5 rounded-full bg-blue-500 transition-all"
              style={{ width: `${mana}%` }}
            />
          </div>
        </div>

        {/* Equipment */}
        <div className="mt-10">
          <h2 className="mb-5 text-2xl font-bold">{t("profile.equipment")}</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg bg-gray-100 p-4 font-semibold">
              <Sword className="text-red-500" />
              {getLocalizedGearName("weapon", equipped.weapon, language)}
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-gray-100 p-4 font-semibold">
              <Shield className="text-blue-500" />
              {getLocalizedGearName("shield", equipped.shield, language)}
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-gray-100 p-4 font-semibold">
              <Gem className="text-purple-500" />
              {getLocalizedGearName("accessory", equipped.accessory, language)}
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-gray-100 p-4 font-semibold">
              <Footprints className="text-emerald-500" />
              {getLocalizedGearName("boots", equipped.boots, language)}
            </div>
          </div>
        </div>

        {/* Achievements */}
        <div className="mt-10">
          <h2 className="mb-5 text-2xl font-bold">{t("profile.achievements")}</h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-yellow-100 p-5 text-center">
              <Trophy className="mx-auto mb-2 text-yellow-600" />
              <h3 className="font-bold">{t("profile.firstQuest")}</h3>
            </div>
            <div className="rounded-lg bg-orange-100 p-5 text-center">
              <Flame className="mx-auto mb-2 text-orange-600" />
              <h3 className="font-bold">{t("profile.streak")}</h3>
            </div>
            <div className="rounded-lg bg-blue-100 p-5 text-center">
              <BookOpen className="mx-auto mb-2 text-blue-600" />
              <h3 className="font-bold">{t("profile.studyMaster")}</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}