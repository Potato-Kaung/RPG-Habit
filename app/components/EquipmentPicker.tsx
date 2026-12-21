"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, X, ArrowRight } from "lucide-react";
import CharacterSprite from "./CharacterSprite";
import { useGame, type EquipResult } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import {
  getEquipmentIcon,
  getEquippedItemId,
  getOwnedGearForSlot,
} from "@/lib/equipmentVisuals";
import { DEFAULT_GEAR_NAMES, type EquipmentSlot } from "@/lib/shopItems";

export default function EquipmentPicker({
  slot,
  onClose,
}: {
  slot: EquipmentSlot;
  onClose: () => void;
}) {
  const { equipped, ownedItems, equipSlot, loading } = useGame();
  const { language, t } = useLanguage();
  const ja = language === "ja";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const savingRef = useRef(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<EquipResult | null>(null);

  const currentId = getEquippedItemId(slot, equipped[slot]);
  const slotNames: Record<EquipmentSlot, string> = {
    weapon: ja ? "武器" : "Weapon",
    shield: ja ? "盾・防具" : "Shield / armor",
    accessory: ja ? "アクセサリー" : "Accessory",
    boots: ja ? "ブーツ" : "Boots",
  };

  const options = [
    {
      id: "default",
      name: DEFAULT_GEAR_NAMES[slot][language],
      description: ja ? "初期装備・無料でいつでも装備できます" : "Starter equipment · always available",
    },
    ...getOwnedGearForSlot(slot, ownedItems).map((item) => ({
      id: item.id,
      name: item.text[language].name,
      description: item.text[language].bonusText,
    })),
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function changeEquipment(itemId: string) {
    if (savingRef.current || loading || itemId === currentId) return;
    savingRef.current = true;
    setSaving(itemId);
    setFeedback(null);
    try {
      setFeedback(await equipSlot(slot, itemId));
    } catch (error) {
      console.error("Equipment change failed:", error);
      setFeedback({
        ok: false,
        message: ja ? "装備の変更に失敗しました。" : "Could not change equipment.",
      });
    } finally {
      savingRef.current = false;
      setSaving(null);
    }
  }

  function close() {
    if (!savingRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.currentTarget === event.target) close();
      }}
      className="fixed inset-0 m-auto max-h-[88dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto border-4 border-[#aaa5b8] bg-[#211d2c] p-0 text-white shadow-2xl backdrop:bg-black/75"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#756b82] pb-4">
          <div>
            <h2 id={titleId} className="text-xl font-bold text-[#e9c575]">
              {ja ? "装備変更" : "Change equipment"} — {slotNames[slot]}
            </h2>
            <p className="mt-1 text-sm text-[#c3bbce]">
              {ja ? "所持している装備から選択してください。" : "Choose an item you already own."}
            </p>
          </div>
          <button
            type="button"
            disabled={saving !== null}
            onClick={close}
            aria-label={ja ? "閉じる" : "Close"}
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#756b82] bg-[#393044] hover:border-[#e9c575] focus-visible:outline-2 focus-visible:outline-[#e9c575] disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[0.9fr_1.1fr]">
          <section className="flex flex-col items-center justify-center border-2 border-[#756b82] bg-[#302a3d] p-2">
            <CharacterSprite
              equipped={equipped}
              alt={ja ? "現在のキャラクター装備" : "Current character equipment"}
              className="w-full max-w-[250px]"
            />
            <p className="mb-2 text-xs text-[#c3bbce]">{ja ? "現在の装備" : "Current equipment"}</p>
          </section>

          <div className="flex min-w-0 flex-col gap-2">
            {feedback && (
              <p
                role="status"
                className={`border p-3 text-sm ${feedback.ok ? "border-emerald-600 bg-emerald-950 text-emerald-200" : "border-red-700 bg-red-950 text-red-200"}`}
              >
                {feedback.message}
              </p>
            )}
            {options.map((item) => {
              const active = item.id === currentId;
              const busy = saving === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={active || loading || saving !== null}
                  onClick={() => void changeEquipment(item.id)}
                  className={`flex min-w-0 items-center gap-3 border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-[#e9c575] ${active ? "border-[#c99d55] bg-[#4b3e32]" : "border-[#756b82] bg-[#393044] hover:border-[#bd67f5] hover:bg-[#494055]"} disabled:cursor-default`}
                >
                  <Image
                    src={getEquipmentIcon(slot, item.id)}
                    alt=""
                    width={64}
                    height={64}
                    unoptimized
                    className="h-14 w-14 shrink-0 object-contain pixelated"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-bold text-white">{item.name}</span>
                    <span className="mt-1 block break-words text-xs text-[#c3bbce]">{item.description}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-[#e9c575]">
                    {active ? <><Check size={15} />{t("shop.equipped")}</> : busy ? (ja ? "保存中..." : "Saving…") : t("shop.equip")}
                  </span>
                </button>
              );
            })}
            <Link
              href="/shop"
              className={`mt-2 flex items-center justify-end gap-2 text-sm font-bold text-[#d4abed] hover:text-white ${saving !== null ? "pointer-events-none opacity-50" : ""}`}
              aria-disabled={saving !== null}
              tabIndex={saving !== null ? -1 : undefined}
              onClick={(event) => { if (savingRef.current) event.preventDefault(); }}
            >
              {ja ? "新しい装備を武具屋で購入" : "Find more equipment in the armory"}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
