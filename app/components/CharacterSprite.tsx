"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { EquippedGear } from "../context/GameContext";
import {
  BOOTS_CLIP,
  HAND_CLIP,
  LUCKY_RING_PLACEMENT,
  SCHOLAR_RING_PLACEMENT,
  SHIELD_PLACEMENTS,
  WEAPON_PLACEMENTS,
  WIND_BOOT_PLACEMENTS,
  getEquippedItemId,
  type WearablePlacement,
} from "@/lib/equipmentVisuals";

const BASE_IMAGE = "/images/equipment/character-base.png";
const LAYER_SIZES = "(max-width: 640px) 70vw, 340px";

function Wearable({ placement }: { placement: WearablePlacement }) {
  const style: CSSProperties = {
    left: `${placement.left}%`,
    top: `${placement.top}%`,
    width: `${placement.width}%`,
    height: `${placement.height}%`,
  };
  return (
    <div className="pointer-events-none absolute" style={style} aria-hidden="true">
      <Image
        src={`/images/equipment/wearable/${placement.file}.png`}
        alt=""
        fill
        unoptimized
        sizes={LAYER_SIZES}
        draggable={false}
        className="pixelated object-fill"
      />
    </div>
  );
}

/**
 * Paper-doll renderer. Keeps the existing four-slot GameContext data unchanged.
 * Each layer is positioned on the same square canvas and scales with the parent.
 */
export default function CharacterSprite({
  equipped,
  alt,
  className = "",
}: {
  equipped: EquippedGear;
  alt: string;
  className?: string;
}) {
  const weaponId = getEquippedItemId("weapon", equipped.weapon);
  const shieldId = getEquippedItemId("shield", equipped.shield);
  const accessoryId = getEquippedItemId("accessory", equipped.accessory);
  const bootsId = getEquippedItemId("boots", equipped.boots);
  const bootsEquipped = bootsId === "wind-boots";
  const weapon = WEAPON_PLACEMENTS[weaponId] ?? WEAPON_PLACEMENTS.default;
  const shield = SHIELD_PLACEMENTS[shieldId];

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative isolate aspect-square select-none ${className}`}
    >
      <Image
        alt=""
        src={BASE_IMAGE}
        fill
        unoptimized
        sizes={LAYER_SIZES}
        draggable={false}
        className="pointer-events-none pixelated object-contain"
        style={bootsEquipped ? { clipPath: BOOTS_CLIP } : undefined}
      />
      {bootsEquipped &&
        WIND_BOOT_PLACEMENTS.map((placement) => (
          <Wearable key={placement.file} placement={placement} />
        ))}
      <Wearable placement={weapon} />
      {/* Repaint the original right glove so the shaft passes behind the fingers. */}
      <Image
        alt=""
        src={BASE_IMAGE}
        fill
        unoptimized
        sizes={LAYER_SIZES}
        draggable={false}
        className="pointer-events-none pixelated object-contain"
        style={{ clipPath: HAND_CLIP }}
      />
      {shield && <Wearable placement={shield} />}
      <Wearable placement={accessoryId === "silver-ring" ? SCHOLAR_RING_PLACEMENT : LUCKY_RING_PLACEMENT} />
    </div>
  );
}
