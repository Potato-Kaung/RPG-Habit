"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";
import { SHOP_ITEMS, type EquipmentSlot } from "@/lib/shopItems";
import { useLanguage } from "./LanguageContext";

const XP_PER_LEVEL = 100;
const HP_PER_LEVEL = 20;
const DEFAULT_GOLD_REWARD = 5;
const MAX_ACTIVE_QUESTS = 5;

export type AdventureTheme = "fantasy";

export interface Quest {
  id: number;
  title: string;
  xpReward: number;
  goldReward: number;
  completed: boolean;
}

export interface PlayerStats {
  playerName: string;
  level: number;
  hp: number;
  maxHp: number;
  xp: number;
  gold: number;
}

export type EquippedGear = Record<EquipmentSlot, string>;

interface GameContextType {
  quests: Quest[];
  activeQuests: Quest[];
  completedQuests: Quest[];
  player: PlayerStats;
  loading: boolean;
  theme: AdventureTheme;
  ownedItems: string[];
  interests: string[];
  saveInterests: (interests: string[]) => Promise<void>;
  equipped: EquippedGear;
  toggleQuest: (questId: number) => Promise<void>;
  addQuest: (
    title: string,
    xpReward?: number,
    goldReward?: number
  ) => Promise<void>;
  loadPlayer: () => Promise<void>;
  updateTheme: (theme: AdventureTheme) => Promise<void>;
  buyItem: (itemId: string) => Promise<{ ok: boolean; message: string }>;
  equipItem: (itemId: string) => Promise<void>;
}

const defaultPlayer: PlayerStats = {
  playerName: "Adventurer",
  level: 1,
  hp: 100,
  maxHp: 100,
  xp: 0,
  gold: 0,
};

const defaultEquipped: EquippedGear = {
  weapon: "default",
  shield: "default",
  accessory: "default",
  boots: "default",
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const { language, t } = useLanguage();
  const [quests, setQuests] = useState<Quest[]>([]);
  const [player, setPlayer] = useState<PlayerStats>(defaultPlayer);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<AdventureTheme>("fantasy");
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [equipped, setEquipped] = useState<EquippedGear>(defaultEquipped);
  const [interests, setInterests] = useState<string[]>([]);

  // Separate active quests from completed quest history.
  const activeQuests = quests.filter((quest) => !quest.completed);
  const completedQuests = quests.filter((quest) => quest.completed);

  const saveInterests = async (newInterests: string[]) => {
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      throw new Error("Please log in first.");
    }

    const allowedInterests = [
      "Sports & Fitness",
      "Gaming",
      "Anime & Manga",
      "Learning & Study",
      "Creativity",
      "Reading & Knowledge",
      "Lifestyle & Habits",
      "Technology & Career",
    ];

    const validInterests = [...new Set(newInterests)].filter((interest) =>
      allowedInterests.includes(interest)
    );

    if (validInterests.length === 0) {
      throw new Error("Please select at least one interest.");
    }

    const { error } = await supabase
      .from("profiles")
      .update({ interests: validInterests })
      .eq("id", session.user.id);

    if (error) throw error;

    setInterests(validInterests);
  };

  // Load initial cached inventory from localStorage before Supabase resolves.
  useEffect(() => {
    try {
      const savedOwned = localStorage.getItem("rpg_habit_owned_items");
      const savedEquipped = localStorage.getItem("rpg_habit_equipped");
      if (savedOwned) setOwnedItems(JSON.parse(savedOwned));
      if (savedEquipped) setEquipped(JSON.parse(savedEquipped));
    } catch (error) {
      console.error("Failed to load local inventory:", error);
    }
  }, []);

  // Load the logged-in player's data including cloud inventory & equipped gear.
  const loadPlayer = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const user = session?.user;

      if (!user) {
        setPlayer(defaultPlayer);
        setQuests([]);
        setTheme("fantasy");
        setInterests([]);
        setOwnedItems([]);
        setEquipped(defaultEquipped);
        return;
      }

      const [
        { data: profile, error: profileError },
        { data: stats, error: statsError },
        { data: tasks, error: tasksError },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("username, theme, interests")
          .eq("id", user.id)
          .maybeSingle(),

        supabase
          .from("player_stats")
          .select("*")
          .eq("user_id", user.id)
          .single(),

        supabase
          .from("tasks")
          .select("id, title, xp_reward, gold_reward, completed")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

      if (profileError) throw profileError;
      if (statsError) throw statsError;
      if (tasksError) throw tasksError;

      const level = Math.max(1, stats.player_level ?? 1);
      const maxHp = 100 + (level - 1) * HP_PER_LEVEL;
      const currentHp = Math.max(0, Math.min(stats.hp ?? 100, maxHp));

      setPlayer({
        playerName:
          profile?.username || user.email?.split("@")[0] || "Adventurer",
        level,
        hp: currentHp,
        maxHp,
        xp: stats.xp ?? 0,
        gold: stats.gold ?? 0,
      });

      setTheme(profile?.theme === "fantasy" ? "fantasy" : "fantasy");
      setInterests(profile?.interests ?? []);

      // Sync cloud owned_items and equipped gear if columns exist on player_stats.
      if (Array.isArray(stats.owned_items)) {
        setOwnedItems(stats.owned_items);
        localStorage.setItem(
          "rpg_habit_owned_items",
          JSON.stringify(stats.owned_items)
        );
      }

      if (stats.equipped && typeof stats.equipped === "object") {
        const mergedEquipped: EquippedGear = {
          ...defaultEquipped,
          ...(stats.equipped as Partial<EquippedGear>),
        };
        setEquipped(mergedEquipped);
        localStorage.setItem(
          "rpg_habit_equipped",
          JSON.stringify(mergedEquipped)
        );
      }

      setQuests(
        (tasks ?? []).map((task) => ({
          id: task.id,
          title: task.title,
          xpReward: task.xp_reward,
          goldReward: task.gold_reward,
          completed: task.completed,
        }))
      );
    } catch (error) {
      console.error("Failed to load player data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload data when authentication state changes.
  useEffect(() => {
    let active = true;

    const refreshPlayer = () => {
      if (active) {
        void loadPlayer();
      }
    };

    refreshPlayer();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      Promise.resolve().then(() => {
        if (active) {
          void loadPlayer();
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadPlayer]);

  // Update and save the player's adventure theme.
  const updateTheme = async (newTheme: AdventureTheme) => {
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError) throw authError;

    if (!session?.user) {
      throw new Error("Please log in first.");
    }

    const { error } = await supabase
      .from("profiles")
      .update({ theme: newTheme })
      .eq("id", session.user.id);

    if (error) {
      console.error("Failed to update theme:", error);
      throw error;
    }

    setTheme(newTheme);
  };

  // Complete a quest and award its rewards.
  const toggleQuest = async (questId: number) => {
    const quest = quests.find((item) => item.id === questId);

    if (!quest || quest.completed) return;

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      console.error(authError ?? "Please log in first.");
      return;
    }

    const user = session.user;

    let newXp = player.xp + quest.xpReward;
    const newGold = player.gold + quest.goldReward;
    let newLevel = player.level;
    let levelsGained = 0;

    while (newXp >= XP_PER_LEVEL) {
      newXp -= XP_PER_LEVEL;
      newLevel += 1;
      levelsGained += 1;
    }

    const newMaxHp = 100 + (newLevel - 1) * HP_PER_LEVEL;
    const newHp =
      levelsGained > 0 ? newMaxHp : Math.min(player.hp, newMaxHp);

    const { data: updatedQuest, error: questError } = await supabase
      .from("tasks")
      .update({ completed: true })
      .eq("id", questId)
      .eq("user_id", user.id)
      .eq("completed", false)
      .select("id")
      .maybeSingle();

    if (questError) {
      console.error("Failed to update quest:", questError);
      return;
    }

    if (!updatedQuest) {
      await loadPlayer();
      return;
    }

    const { error: statsError } = await supabase
      .from("player_stats")
      .update({
        xp: newXp,
        hp: newHp,
        player_level: newLevel,
        gold: newGold,
      })
      .eq("user_id", user.id);

    if (statsError) {
      console.error("Failed to update player stats:", statsError);
      await loadPlayer();
      return;
    }

    setQuests((previous) =>
      previous.map((item) =>
        item.id === questId ? { ...item, completed: true } : item
      )
    );

    setPlayer((previous) => ({
      ...previous,
      xp: newXp,
      gold: newGold,
      level: newLevel,
      hp: newHp,
      maxHp: newMaxHp,
    }));
  };

  // Add a new quest, provided an active slot is available.
  const addQuest = async (
    title: string,
    requestedXpReward?: number,
    requestedGoldReward?: number
  ) => {
    const trimmedTitle = title.trim();

    if (!trimmedTitle) return;

    if (activeQuests.length >= MAX_ACTIVE_QUESTS) {
      console.warn("You can only have 5 active quests.");
      return;
    }

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      console.error(authError ?? "Please log in first.");
      return;
    }

    const user = session.user;

    const { count, error: countError } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("completed", false);

    if (countError) {
      console.error("Failed to check active quests:", countError);
      return;
    }

    if ((count ?? 0) >= MAX_ACTIVE_QUESTS) {
      await loadPlayer();
      console.warn("You can only have 5 active quests.");
      return;
    }

    const xpReward =
      requestedXpReward ?? Math.floor(Math.random() * 41) + 10;
    const goldReward = requestedGoldReward ?? DEFAULT_GOLD_REWARD;

    if (
      !Number.isInteger(xpReward) ||
      xpReward < 10 ||
      xpReward > 50 ||
      !Number.isInteger(goldReward) ||
      goldReward < 5 ||
      goldReward > 20
    ) {
      console.error("Invalid quest rewards.");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        title: trimmedTitle,
        xp_reward: xpReward,
        gold_reward: goldReward,
        completed: false,
      })
      .select("id, title, xp_reward, gold_reward, completed")
      .single();

    if (error) {
      console.error("Failed to add quest:", error);
      return;
    }

    setQuests((previous) => [
      ...previous,
      {
        id: data.id,
        title: data.title,
        xpReward: data.xp_reward,
        goldReward: data.gold_reward,
        completed: data.completed,
      },
    ]);
  };

  // Equip an owned item and persist the equipped slot to Supabase & localStorage.
  const equipItem = async (itemId: string) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    const updated: EquippedGear = { ...equipped, [item.slot]: item.id };
    setEquipped(updated);
    localStorage.setItem("rpg_habit_equipped", JSON.stringify(updated));

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      const { error } = await supabase
        .from("player_stats")
        .update({ equipped: updated })
        .eq("user_id", session.user.id);

      if (error) {
        console.warn(
          "Equipped locally, but failed to sync to Supabase (run the SQL migration if not applied):",
          error.message
        );
      }
    }
  };

  // Purchase an item using Gold and sync gold, owned_items, and equipped to Supabase.
  const buyItem = async (
    itemId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return { ok: false, message: t("shop.itemNotFound") };
    }

    const localizedName = item.text[language].name;

    if (ownedItems.includes(item.id)) {
      await equipItem(item.id);
      return { ok: true, message: t("shop.equippedItem", { name: localizedName }) };
    }

    if (player.gold < item.price) {
      return {
        ok: false,
        message: t("shop.notEnoughDetails", {
          required: item.price,
          current: player.gold,
        }),
      };
    }

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      return { ok: false, message: t("shop.loginFirst") };
    }

    const newGold = player.gold - item.price;
    const nextOwned = [...ownedItems, item.id];
    const nextEquipped: EquippedGear = { ...equipped, [item.slot]: item.id };

    const { error: statsError } = await supabase
      .from("player_stats")
      .update({
        gold: newGold,
        owned_items: nextOwned,
        equipped: nextEquipped,
      })
      .eq("user_id", session.user.id);

    if (statsError) {
      console.error("Failed to purchase item:", statsError);
      return { ok: false, message: t("shop.purchaseFailed") };
    }

    setPlayer((prev) => ({ ...prev, gold: newGold }));
    setOwnedItems(nextOwned);
    setEquipped(nextEquipped);
    localStorage.setItem("rpg_habit_owned_items", JSON.stringify(nextOwned));
    localStorage.setItem("rpg_habit_equipped", JSON.stringify(nextEquipped));

    return {
      ok: true,
      message: t("shop.purchasedEquipped", {
        name: localizedName,
        price: item.price,
      }),
    };
  };

  return (
    <GameContext.Provider
      value={{
        quests,
        activeQuests,
        completedQuests,
        player,
        loading,
        theme,
        ownedItems,
        equipped,
        toggleQuest,
        addQuest,
        loadPlayer,
        updateTheme,
        buyItem,
        equipItem,
        interests,
        saveInterests,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);

  if (!context) {
    throw new Error("useGame must be used inside GameProvider");
  }

  return context;
}