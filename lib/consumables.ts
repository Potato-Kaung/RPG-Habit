import type { Language } from "@/app/context/LanguageContext";

export type ConsumableInventory = Record<string, number>;

export interface ConsumableItem {
  id: string;
  price: number;
  heal: number;
  image: string;
  text: Record<Language, { name: string; description: string }>;
}

export const MINOR_HEALTH_POTION: ConsumableItem = {
  id: "minor-health-potion",
  price: 15,
  heal: 30,
  image: "/images/consumables/minor-health-potion.png",
  text: {
    en: { name: "Minor Health Potion", description: "Restores up to 30 HP during your turn in the dungeon. Does not end your turn." },
    ja: { name: "下級回復ポーション", description: "ダンジョンの自分のターンにHPを最大30回復する。使用してもターンを消費しない。" },
  },
};

export const CONSUMABLE_ITEMS: ConsumableItem[] = [MINOR_HEALTH_POTION];

export function isConsumableInventory(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function normalizeConsumables(value: unknown): ConsumableInventory {
  if (!isConsumableInventory(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] =>
      typeof entry[1] === "number" && Number.isSafeInteger(entry[1]) &&
      entry[1] >= 0 && entry[1] <= 999),
  );
}

export function getConsumableCount(inventory: ConsumableInventory, itemId: string): number {
  return Object.prototype.hasOwnProperty.call(inventory, itemId) ? inventory[itemId] : 0;
}

export function canUseHealthPotion(data: {
  hp: number;
  maxHp: number;
  enemyHp: number;
  phase: "player" | "enemy";
  quantity: number;
  busy: boolean;
  ready: boolean;
}): boolean {
  return data.ready && !data.busy && data.quantity > 0 &&
    data.phase === "player" && data.enemyHp > 0 && data.hp > 0 && data.hp < data.maxHp;
}

export function consumableErrorMessage(error: unknown, language: Language): string {
  const message = error && typeof error === "object" && "message" in error
    ? String(error.message)
    : String(error);
  const ja = language === "ja";
  const messages: Record<string, [string, string]> = {
    QF_LOGIN_REQUIRED: ["Please log in first.", "先にログインしてください。"],
    QF_NOT_ENOUGH_GOLD: ["Not enough Gold.", "ゴールドが足りません。"],
    QF_NO_POTION: ["You do not have this potion.", "ポーションを所持していません。"],
    QF_HP_FULL: ["Your HP is already full.", "HPはすでに満タンです。"],
    QF_PLAYER_DEFEATED: ["Potions cannot revive a defeated character.", "戦闘不能中はポーションを使用できません。"],
    QF_STACK_LIMIT: ["You can hold up to 999 of this item.", "このアイテムの所持上限は999個です。"],
    QF_INVALID_QUANTITY: ["Invalid purchase quantity.", "購入数が無効です。"],
    QF_UNKNOWN_ITEM: ["Item not found.", "アイテムが見つかりません。"],
  };
  for (const [key, text] of Object.entries(messages)) {
    if (message.includes(key)) return text[ja ? 1 : 0];
  }
  return ja ? "アイテムの処理に失敗しました。データベース設定を確認して再試行してください。" : "Could not process item. Check the database setup and try again.";
}
