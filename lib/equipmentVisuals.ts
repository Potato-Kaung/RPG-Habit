import { SHOP_ITEMS, type EquipmentSlot } from "./shopItems";

/** Normalize saved IDs and older localized display names to a canonical item ID. */
export function getEquippedItemId(slot: EquipmentSlot, value: unknown): string {
  if (typeof value !== "string") return "default";
  const item = SHOP_ITEMS.find(
    (entry) =>
      entry.slot === slot &&
      (entry.id === value || entry.text.en.name === value || entry.text.ja.name === value)
  );
  return item?.id ?? "default";
}

export function getShopIcon(itemId: string): string | undefined {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  return item ? `/images/equipment/shop/${item.id}.png` : undefined;
}

/** Starter equipment is always available, independent of paid inventory. */
export const STARTER_ICONS: Record<EquipmentSlot, string> = {
  weapon: "/images/equipment/wearable/basic-longsword.png",
  shield: "/images/equipment/starter/leather-armor.png",
  accessory: "/images/equipment/starter/lucky-ring.png",
  boots: "/images/equipment/starter/traveler-boots.png",
};

export function getEquipmentIcon(slot: EquipmentSlot, value: unknown): string {
  const id = getEquippedItemId(slot, value);
  return getShopIcon(id) ?? STARTER_ICONS[slot];
}

export function getOwnedGearForSlot(slot: EquipmentSlot, ownedItems: readonly string[]) {
  return SHOP_ITEMS.filter((item) => item.slot === slot && ownedItems.includes(item.id));
}

export function canEquipGear(
  slot: EquipmentSlot,
  itemId: string,
  ownedItems: readonly string[],
): boolean {
  if (!Object.prototype.hasOwnProperty.call(STARTER_ICONS, slot)) return false;
  return itemId === "default" || getOwnedGearForSlot(slot, ownedItems).some((item) => item.id === itemId);
}

/** Positions are percentages of the square 1254×1254 source character canvas. */
export type WearablePlacement = {
  file: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

export const WEAPON_PLACEMENTS: Record<string, WearablePlacement> = {
  default: { file: "basic-longsword", left: 57.7, top: 19.6, width: 30, height: 43 },
  "iron-spear": { file: "iron-spear", left: 54, top: 19.5, width: 27, height: 52.5 },
  "dragon-lance": { file: "dragon-lance", left: 53.8, top: 18, width: 27.8, height: 54.5 },
};

export const SHIELD_PLACEMENTS: Record<string, WearablePlacement> = {
  "iron-buckler": { file: "iron-buckler", left: 26.3, top: 49.8, width: 23, height: 24 },
  "tower-shield": { file: "tower-shield", left: 25.7, top: 41.8, width: 19.8, height: 31.8 },
};

export const WIND_BOOT_PLACEMENTS: WearablePlacement[] = [
  { file: "wind-boots-left", left: 36.2, top: 69, width: 11.5, height: 12.9 },
  { file: "wind-boots-right", left: 49.4, top: 69, width: 13, height: 12.9 },
];

export const LUCKY_RING_PLACEMENT: WearablePlacement = {
  file: "lucky-ring", left: 62.4, top: 54.9, width: 2.2, height: 2.2,
};

export const SCHOLAR_RING_PLACEMENT: WearablePlacement = {
  file: "silver-ring", left: 62.2, top: 54.7, width: 2.7, height: 2.7,
};

/** Keep the gloved fingers in front of the weapon and remove old boots when swapped. */
export const HAND_CLIP =
  "polygon(59% 53.1%, 62% 52.7%, 65% 53.4%, 66.6% 54.5%, 66.4% 57.3%, 64.7% 59.2%, 61.1% 59.3%, 58.7% 57.8%, 58.5% 54.6%)";
export const BOOTS_CLIP =
  "polygon(0 0, 100% 0, 100% 100%, 64% 100%, 64% 70.1%, 35% 70.1%, 35% 100%, 0 100%)";
