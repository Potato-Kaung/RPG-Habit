"use client";

import { useState } from "react";
import Image from "next/image";
import CharacterSprite from "../components/CharacterSprite";
import { getEquippedItemId, getShopIcon } from "@/lib/equipmentVisuals";
import { CONSUMABLE_ITEMS, getConsumableCount } from "@/lib/consumables";
import {
  Coins,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import AuthGuard from "../components/AuthGuard";
import { useGame } from "../context/GameContext";
import { SHOP_ITEMS, type EquipmentSlot } from "@/lib/shopItems";
import { useLanguage } from "../context/LanguageContext";

type ShopTab = "all" | EquipmentSlot | "consumables";

export default function ShopPage() {
  const { player, ownedItems, equipped, buyItem, equipItem, consumables, consumablesReady, buyConsumable, loading } = useGame();
  const { language, t } = useLanguage();
  const [selectedTab, setSelectedTab] = useState<ShopTab>("all");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const filteredItems =
    selectedTab === "all"
      ? SHOP_ITEMS
      : selectedTab === "consumables"
        ? []
        : SHOP_ITEMS.filter((item) => item.slot === selectedTab);

  const showConsumables = selectedTab === "all" || selectedTab === "consumables";

  // Handle buying a new item or equipping an already owned one.
  const handleAction = async (itemId: string, isOwned: boolean) => {
    if (buyingId) return;
    setBuyingId(itemId);
    try {
      const result = isOwned ? await equipItem(itemId) : await buyItem(itemId);
      setFeedback(result);
    } catch (error) {
      console.error("Shop action failed:", error);
      setFeedback({ ok: false, message: t("shop.purchaseFailed") });
    } finally {
      setBuyingId(null);
    }
  };

  const handlePotionPurchase = async (itemId: string) => {
    if (buyingId || !consumablesReady || loading) return;
    setBuyingId(itemId);
    try {
      setFeedback(await buyConsumable(itemId, 1));
    } catch (error) {
      console.error("Potion purchase failed:", error);
      setFeedback({ ok: false, message: t("shop.purchaseFailed") });
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <AuthGuard>
      <div>
        {/* Shop Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-xl bg-slate-900 p-6 text-white shadow-lg md:flex-row md:items-center">
          <div>
            <h1 className="text-4xl font-bold">{t("shop.title")}</h1>
            <p className="mt-2 text-gray-300">{t("shop.subtitle")}</p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-yellow-500/40 bg-slate-800 px-5 py-3">
            <Coins className="h-7 w-7 text-yellow-400" />
            <div>
              <p className="text-xs text-gray-400">{t("shop.availableGold")}</p>
              <p className="text-2xl font-bold text-yellow-400">
                {player.gold} G
              </p>
            </div>
          </div>
        </div>

        {/* Purchase / Equip Feedback Banner */}
        {feedback && (
          <div
            className={`mb-6 rounded-xl border p-4 font-medium ${
              feedback.ok
                ? "border-green-300 bg-green-50 text-green-800"
                : "border-red-300 bg-red-50 text-red-800"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Live view of the equipment currently saved by GameContext. */}
        <section className="mb-8 flex flex-col items-center gap-4 rounded-xl border border-slate-700 bg-slate-900 p-4 text-white sm:flex-row">
          <CharacterSprite equipped={equipped} alt={language === "ja" ? "装備中のキャラクター" : "Your equipped character"} className="w-full max-w-[240px]" />
          <div>
            <h2 className="text-xl font-bold">{language === "ja" ? "現在の装備" : "Current equipment"}</h2>
            <p className="mt-2 text-sm text-slate-300">{language === "ja" ? "購入・装備すると外見が変わります。" : "Your character appearance updates when you buy or equip an item."}</p>
          </div>
        </section>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { key: "all", label: t("shop.allGear") },
            { key: "weapon", label: t("shop.weapons") },
            { key: "shield", label: t("shop.shields") },
            { key: "accessory", label: t("shop.accessories") },
            { key: "boots", label: t("shop.boots") },
            { key: "consumables", label: language === "ja" ? "🧪 消費アイテム" : "🧪 Consumables" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() =>
                setSelectedTab(tab.key as ShopTab)
              }
              className={`rounded-lg px-4 py-2 font-semibold transition ${
                selectedTab === tab.key
                  ? "bg-slate-900 text-white shadow"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const localized = item.text[language];
            const isOwned = ownedItems.includes(item.id);
            const isEquipped =
              getEquippedItemId(item.slot, equipped[item.slot]) === item.id;
            const canAfford = player.gold >= item.price;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border-2 bg-white p-6 shadow transition ${
                  isEquipped
                    ? "border-blue-500 ring-2 ring-blue-200"
                    : "border-transparent"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={getShopIcon(item.id)!}
                        alt={localized.name}
                        width={112}
                        height={112}
                        className="h-full w-full object-contain pixelated"
                      />
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-sm font-bold text-yellow-800">
                      <Coins className="h-4 w-4 text-yellow-600" />
                      {item.price} G
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-bold text-slate-900">
                    {localized.name}
                  </h2>

                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-indigo-600">
                    <Sparkles className="h-4 w-4" />
                    {localized.bonusText}
                  </p>

                  <p className="mt-3 text-sm text-gray-600">
                    {localized.description}
                  </p>
                </div>

                <div className="mt-6">
                  {isEquipped ? (
                    <button
                      disabled
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-100 py-2.5 font-bold text-blue-700"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      {t("shop.equipped")}
                    </button>
                  ) : isOwned ? (
                    <button
                      disabled={buyingId !== null}
                      onClick={() => handleAction(item.id, true)}
                      className="w-full rounded-lg bg-slate-800 py-2.5 font-bold text-white hover:bg-slate-700 disabled:opacity-60"
                    >
                      {t("shop.equip")}
                    </button>
                  ) : (
                    <button
                      disabled={!canAfford || buyingId !== null}
                      onClick={() => handleAction(item.id, false)}
                      className={`w-full rounded-lg py-2.5 font-bold text-white transition ${
                        canAfford
                          ? "bg-amber-600 hover:bg-amber-700"
                          : "cursor-not-allowed bg-gray-300 text-gray-500"
                      }`}
                    >
                      {buyingId === item.id
                        ? t("shop.purchasing")
                        : canAfford
                        ? t("shop.buy", { price: item.price })
                        : t("shop.notEnough")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {showConsumables && CONSUMABLE_ITEMS.map((item) => {
            const count = getConsumableCount(consumables, item.id);
            const canAfford = player.gold >= item.price;
            const canBuy = consumablesReady && !loading && canAfford && count < 999 && buyingId === null;
            return (
              <article key={item.id} className="flex flex-col justify-between rounded-xl border-2 border-emerald-200 bg-white p-6 shadow">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={item.image}
                        alt={item.text[language].name}
                        width={112}
                        height={112}
                        unoptimized
                        className="h-full w-full object-contain pixelated"
                      />
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-sm font-bold text-yellow-800">
                      <Coins className="h-4 w-4 text-yellow-600" />
                      {item.price} G
                    </span>
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-slate-900">{item.text[language].name}</h2>
                  <p className="mt-1 font-semibold text-emerald-700">+{item.heal} HP</p>
                  <p className="mt-3 text-sm text-gray-600">{item.text[language].description}</p>
                  <div className="mt-3 rounded-md bg-slate-100 p-2 text-sm font-semibold text-slate-700">
                    {language === "ja" ? "所持数" : "In inventory"}: {count}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => void handlePotionPurchase(item.id)}
                  className="mt-6 w-full rounded-lg bg-emerald-700 py-2.5 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  {buyingId === item.id ? t("shop.purchasing")
                    : !consumablesReady ? (language === "ja" ? "アイテムデータ未設定" : "Item data not ready")
                    : count >= 999 ? (language === "ja" ? "所持上限" : "Inventory full")
                    : !canAfford ? t("shop.notEnough")
                    : t("shop.buy", { price: item.price })}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </AuthGuard>
  );
}