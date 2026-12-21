"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { EquippedGear } from "../context/GameContext";
import {
  HAND_CLIP,
  SHIELD_PLACEMENTS,
  WEAPON_PLACEMENTS,
  getEquippedItemId,
  type WearablePlacement,
} from "@/lib/equipmentVisuals";
import {
  FITTED_BODY_CLIP,
  FITTED_BOOT_PLACEMENTS,
  FITTED_RING_PLACEMENTS,
} from "@/lib/wornEquipment";

const BASE_IMAGE = "/images/equipment/character-base.png";
const LAYER_SIZES = "(max-width: 640px) 70vw, 340px";

function Wearable({
  placement,
  folder = "wearable",
}: {
  placement: WearablePlacement;
  folder?: "wearable" | "worn";
}) {
  const style: CSSProperties = {
    left: `${placement.left}%`,
    top: `${placement.top}%`,
    width: `${placement.width}%`,
    height: `${placement.height}%`,
  };
  return (
    <div className="pointer-events-none absolute" style={style} aria-hidden="true">
      <Image
        src={`/images/equipment/${folder}/${placement.file}.png`}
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

/** Worn layers are sandwiched behind the pants/glove instead of using shop icon art. */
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
  const boots = FITTED_BOOT_PLACEMENTS[bootsId];
  const weapon = WEAPON_PLACEMENTS[weaponId] ?? WEAPON_PLACEMENTS.default;
  const shield = SHIELD_PLACEMENTS[shieldId];
  const accessory = FITTED_RING_PLACEMENTS[accessoryId] ?? FITTED_RING_PLACEMENTS.default;

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative isolate aspect-square select-none ${className}`}
    >
      {/* Worn legs go behind the body; the pants cover the rear of the cuffs. */}
      {boots?.map((placement) => (
        <Wearable key={placement.file} placement={placement} folder="worn" />
      ))}
      <Image
        alt=""
        src={BASE_IMAGE}
        fill
        unoptimized
        sizes={LAYER_SIZES}
        draggable={false}
        className="pointer-events-none pixelated object-contain"
        style={boots ? { clipPath: FITTED_BODY_CLIP } : undefined}
      />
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
      {/* Only the front band is visible across the finger. */}
      <Wearable placement={accessory} folder="worn" />
      {shield && <Wearable placement={shield} />}
    </div>
  );
}
