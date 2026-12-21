import type { Language } from "@/app/context/LanguageContext";

export type EquipmentSlot = "weapon" | "shield" | "accessory" | "boots";

export interface LocalizedItemText {
  name: string;
  bonusText: string;
  description: string;
}

export interface ShopItem {
  id: string;
  slot: EquipmentSlot;
  price: number;
  text: Record<Language, LocalizedItemText>;
}

export const DEFAULT_GEAR_NAMES: Record<EquipmentSlot, Record<Language, string>> = {
  weapon: { en: "Basic Longsword", ja: "初心者の長剣" },
  shield: { en: "Leather Armor", ja: "革の鎧" },
  accessory: { en: "Lucky Ring", ja: "幸運の指輪" },
  boots: { en: "Traveler Boots", ja: "旅人のブーツ" },
};

export const SHOP_ITEMS: ShopItem[] = [
  // Weapons (Spears & Lances)
  {
    id: "iron-spear",
    slot: "weapon",
    price: 30,
    text: {
      en: {
        name: "Iron Spear",
        bonusText: "ATK +12 | Focus Boost",
        description:
          "A well-balanced iron spear forged to pierce through tough daily quests.",
      },
      ja: {
        name: "鉄の槍",
        bonusText: "攻撃力 +12 | 集中力アップ",
        description:
          "日々の手強いクエストを貫くために鍛えられた、バランスの良い鉄製の槍。",
      },
    },
  },
  {
    id: "dragon-lance",
    slot: "weapon",
    price: 80,
    text: {
      en: {
        name: "Dragon Lance",
        bonusText: "ATK +35 | Elite Hero's Mark",
        description:
          "A masterwork steel lance engraved with dragon scales, wielded only by wealthy adventurers.",
      },
      ja: {
        name: "ドラゴンランス",
        bonusText: "攻撃力 +35 | 精鋭の勇者の証",
        description:
          "竜の鱗が刻まれた名工の鋼鉄槍。富と実力を兼ね備えた冒険者のみが扱える。",
      },
    },
  },
  // Shields & Armor
  {
    id: "iron-buckler",
    slot: "shield",
    price: 25,
    text: {
      en: {
        name: "Iron Buckler",
        bonusText: "DEF +10 | Temptation Guard",
        description:
          "A sturdy round shield that helps deflect distractions and laziness.",
      },
      ja: {
        name: "鉄のバックラー",
        bonusText: "防御力 +10 | 誘惑ガード",
        description:
          "雑念や怠け心を弾き返す、頑丈な鉄製の小型円盾。",
      },
    },
  },
  {
    id: "tower-shield",
    slot: "shield",
    price: 75,
    text: {
      en: {
        name: "Guardian Tower Shield",
        bonusText: "DEF +30 | Iron Will Defense",
        description:
          "A massive heavy shield forming an unbreakable wall of self-discipline.",
      },
      ja: {
        name: "守護者のタワーシールド",
        bonusText: "防御力 +30 | 鉄壁の自制心",
        description:
          "全身を覆う重厚な大盾。いかなる先延ばし癖も通さない鉄壁の守りを誇る。",
      },
    },
  },
  // Accessories & Boots
  {
    id: "silver-ring",
    slot: "accessory",
    price: 40,
    text: {
      en: {
        name: "Scholar's Ring",
        bonusText: "INT +15 | Study Efficiency",
        description:
          "A sapphire-set ring that sharpens your mind during coding and study sessions.",
      },
      ja: {
        name: "賢者の指輪",
        bonusText: "知力 +15 | 学習効率アップ",
        description:
          "サファイアが輝く指輪。プログラミングや勉強中の思考を研ぎ澄ます。",
      },
    },
  },
  {
    id: "wind-boots",
    slot: "boots",
    price: 35,
    text: {
      en: {
        name: "Windrunner Boots",
        bonusText: "SPD +15 | Rapid Action",
        description:
          "Lightweight leather boots built to help you start your daily habits without hesitation.",
      },
      ja: {
        name: "疾風のブーツ",
        bonusText: "敏捷 +15 | 行動力アップ",
        description:
          "迷わず毎日の習慣に取りかかれるよう作られた、軽やかな革製の戦靴。",
      },
    },
  },
];

// Resolve any stored item ID or legacy English name into the active language.
export function getLocalizedGearName(
  slot: EquipmentSlot,
  storedValue: string,
  language: Language
): string {
  const byId = SHOP_ITEMS.find((item) => item.id === storedValue);
  if (byId) return byId.text[language].name;

  const byLegacyName = SHOP_ITEMS.find(
    (item) => item.text.en.name === storedValue || item.text.ja.name === storedValue
  );
  if (byLegacyName) return byLegacyName.text[language].name;

  return DEFAULT_GEAR_NAMES[slot][language];
}