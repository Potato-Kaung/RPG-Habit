"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";

export type Language = "en" | "ja";
type MessageValues = Record<string, string | number>;
type Translator = (key: string, values?: MessageValues) => string;

const messages: Record<Language, Record<string, string>> = {
  en: {
    "nav.home": "Home", "nav.dashboard": "Dashboard", "nav.quests": "Quests",
    "nav.shop": "Shop", "nav.profile": "Profile", "nav.settings": "Settings",
    "nav.login": "Log in", "nav.logout": "Log out", "nav.openMenu": "Open menu",
    "nav.closeMenu": "Close menu", "language.label": "Language", "language.english": "English",
    "language.japanese": "日本語", "common.loading": "Loading...", "common.backHome": "← Back to home",
    "common.gold": "Gold", "common.level": "Level", "common.hp": "HP", "common.xp": "XP",
    "common.email": "Email", "common.password": "Password", "common.username": "Username",
    "dashboard.title": "RPG Habit Dashboard", "dashboard.welcome": "Welcome back, {name}!",
    "dashboard.health": "Health", "dashboard.experience": "Experience", "dashboard.gold": "Gold",
    "dashboard.level": "Player Level", "dashboard.status": "Character Status",
    "dashboard.today": "Today's Quest", "dashboard.reward": "Reward",
    "dashboard.complete": "Complete Quest", "dashboard.allDone": "All quests complete! Head to the Quests page to add more.",
    "quests.loading": "Loading your quests...", "quests.title": "Quests",
    "quests.subtitle": "Take a quest, beat the clock, collect the reward.",
    "quests.level": "Level {level}", "quests.slots": "Quest slots", "quests.slotsUsed": "{used} of {max} used",
    "quests.slotsFull": "All slots are full. Finish a quest to free one.",
    "quests.questMaster": "Quest Master", "quests.questMasterDescription": "Reads what you have finished lately and hands you the next challenge in the same line of work.",
    "quests.readingHistory": "Reading your history...", "quests.ask": "Ask for a quest",
    "quests.category": "Category", "quests.difficulty": "Difficulty", "quests.timer": "Timer",
    "quests.random": "Random", "quests.reward": "Reward", "quests.toFinish": "To finish this quest:",
    "quests.accepting": "Accepting...", "quests.acceptStart": "Accept and start the clock", "quests.pass": "Pass",
    "quests.active": "Active quests", "quests.writeOwn": "Write your own quest", "quests.add": "Add",
    "quests.noneActive": "No active quests. Ask the Quest Master for one, or write your own.",
    "quests.finished": "Finished quests", "quests.completedCount": "{count} completed", "quests.hide": "Hide",
    "quests.show": "Show", "quests.noneFinished": "Nothing finished yet. Completed quests will be listed here.",
    "quests.completeAria": "Complete {title}", "quests.xpProgress": "XP progress",
    "quests.invalidAI": "The AI did not return a valid quest.", "quests.incompleteAI": "The AI generated an incomplete quest. Please try again.",
    "quests.duplicateAI": "The AI generated an existing active quest. Please try again.", "quests.acceptFailed": "Could not accept this quest. Please try again.",
    "shop.title": "Adventurer's Armory", "shop.subtitle": "Spend the Gold earned from quests on weapons, shields, and gear!",
    "shop.availableGold": "Available Gold", "shop.allGear": "All Gear", "shop.weapons": "⚔️ Weapons & Spears",
    "shop.shields": "🛡️ Shields", "shop.accessories": "💍 Accessories", "shop.boots": "👢 Boots",
    "shop.equipped": "Equipped", "shop.equip": "Equip Item", "shop.purchasing": "Purchasing...",
    "shop.buy": "Buy ({price} G)", "shop.notEnough": "Not Enough Gold",
    "shop.itemNotFound": "Item not found.", "shop.loginFirst": "Please log in first.",
    "shop.equippedItem": "Equipped {name}!", "shop.notEnoughDetails": "Not enough Gold. Requires {required} G; you have {current} G.",
    "shop.purchaseFailed": "Purchase failed. Please try again later.", "shop.purchasedEquipped": "Purchased and equipped {name} for {price} G!",
    "settings.title": "Settings", "settings.subtitle": "Manage your account.", "settings.account": "Account",
    "settings.loadingAccount": "Loading your account...", "settings.questsCompleted": "Quests completed",
    "settings.memberSince": "Member since", "settings.signOut": "Sign out", "settings.loggingOut": "Logging out...",
    "settings.loggingOutEverywhere": "Logging out everywhere...", "settings.logoutAll": "Log out on all devices",
    "settings.logoutError": "Could not log out. Please try again.", "settings.about": "About",
    "settings.language": "Language", "settings.languageHelp": "Choose the language used throughout QuestForge.",
    "profile.title": "Character profile", "profile.subtitle": "Your RPG Character", "profile.beginner": "Beginner Adventurer",
    "profile.mana": "Mana", "profile.equipment": "Equipment", "profile.achievements": "Achievements",
    "profile.heroAlt": "Hero", "profile.firstQuest": "First Quest", "profile.streak": "7-Day Streak",
    "profile.studyMaster": "Study Master", "profile.weapon": "Weapon", "profile.shield": "Shield",
    "profile.accessory": "Accessory", "profile.boots": "Boots",
    "login.checking": "Checking login...", "login.brandLine": "Your journey begins here.",
    "login.title": "Welcome back", "login.description": "Return to your journey, continue your quests, and build your legend one day at a time.",
    "login.emailPlaceholder": "Enter your email", "login.passwordPlaceholder": "Enter your password",
    "login.forgot": "Forgot password?", "login.submit": "Log in", "login.submitting": "Entering your world...",
    "login.newPlayer": "New adventurer?", "login.createAccount": "Create an account", "login.footer": "Forge your habits. Level up your life.",
    "signup.brandLine": "Begin your journey.", "signup.title": "Create your account",
    "signup.description": "Forge new habits, complete quests, earn rewards, and begin your adventure with QuestForge.",
    "signup.usernamePlaceholder": "Choose your player name", "signup.emailPlaceholder": "Enter your email",
    "signup.passwordPlaceholder": "At least 6 characters", "signup.submit": "Create Account",
    "signup.submitting": "Creating your character...", "signup.existing": "Already have an account?", "signup.login": "Log in",
    "signup.footer": "Forge your habits. Level up your life.",
    "auth.validationLogin": "Enter a valid email and a password of at least 6 characters.",
    "auth.validationSignup": "Please enter a username, valid email, and password of at least 6 characters.",
    "auth.noSession": "No session was returned. Please try again.", "auth.signupSuccess": "Account created! Please check your email to confirm your account, then log in.",
    "auth.genericError": "Something went wrong.", "auth.confirmEmail": "Account created! Check your email to confirm your account.",
    "difficulty.Easy": "Easy", "difficulty.Medium": "Medium", "difficulty.Hard": "Hard",
  },
  ja: {
    "nav.home": "ホーム", "nav.dashboard": "ダッシュボード", "nav.quests": "クエスト",
    "nav.shop": "ショップ", "nav.profile": "プロフィール", "nav.settings": "設定",
    "nav.login": "ログイン", "nav.logout": "ログアウト", "nav.openMenu": "メニューを開く",
    "nav.closeMenu": "メニューを閉じる", "language.label": "言語", "language.english": "English",
    "language.japanese": "日本語", "common.loading": "読み込み中...", "common.backHome": "← ホームに戻る",
    "common.gold": "ゴールド", "common.level": "レベル", "common.hp": "HP", "common.xp": "経験値",
    "common.email": "メールアドレス", "common.password": "パスワード", "common.username": "ユーザー名",
    "dashboard.title": "RPG習慣ダッシュボード", "dashboard.welcome": "おかえりなさい、{name}さん！",
    "dashboard.health": "体力", "dashboard.experience": "経験値", "dashboard.gold": "ゴールド",
    "dashboard.level": "プレイヤーレベル", "dashboard.status": "キャラクターのステータス",
    "dashboard.today": "今日のクエスト", "dashboard.reward": "報酬",
    "dashboard.complete": "クエストを達成", "dashboard.allDone": "すべてのクエストを達成しました！クエストページから新しいクエストを追加しましょう。",
    "quests.loading": "クエストを読み込んでいます...", "quests.title": "クエスト",
    "quests.subtitle": "クエストに挑戦し、制限時間内に達成して報酬を獲得しましょう。",
    "quests.level": "レベル {level}", "quests.slots": "クエスト枠", "quests.slotsUsed": "{max}枠中 {used}枠使用中",
    "quests.slotsFull": "クエスト枠がいっぱいです。クエストを達成して空きを作りましょう。",
    "quests.questMaster": "クエストマスター", "quests.questMasterDescription": "最近達成した内容を分析し、同じ分野の次のチャレンジを提案します。",
    "quests.readingHistory": "履歴を分析しています...", "quests.ask": "クエストを提案してもらう",
    "quests.category": "カテゴリ", "quests.difficulty": "難易度", "quests.timer": "タイマー",
    "quests.random": "ランダム", "quests.reward": "報酬", "quests.toFinish": "達成条件：",
    "quests.accepting": "追加しています...", "quests.acceptStart": "承認してタイマーを開始", "quests.pass": "スキップ",
    "quests.active": "進行中のクエスト", "quests.writeOwn": "自分でクエストを作成", "quests.add": "追加",
    "quests.noneActive": "進行中のクエストはありません。クエストマスターに提案してもらうか、自分で作成しましょう。",
    "quests.finished": "達成済みクエスト", "quests.completedCount": "{count}件達成", "quests.hide": "閉じる",
    "quests.show": "表示する", "quests.noneFinished": "まだ達成したクエストはありません。達成したクエストはここに表示されます。",
    "quests.completeAria": "{title}を達成", "quests.xpProgress": "経験値の進捗",
    "quests.invalidAI": "AIが有効なクエストを返しませんでした。", "quests.incompleteAI": "AIのクエスト内容が不完全です。もう一度お試しください。",
    "quests.duplicateAI": "進行中のクエストと重複しています。もう一度お試しください。", "quests.acceptFailed": "クエストを追加できませんでした。もう一度お試しください。",
    "shop.title": "冒険者の武具屋", "shop.subtitle": "クエストで獲得したゴールドで武器、防具、装備を購入しましょう！",
    "shop.availableGold": "所持ゴールド", "shop.allGear": "すべて", "shop.weapons": "⚔️ 武器・槍",
    "shop.shields": "🛡️ 盾", "shop.accessories": "💍 アクセサリー", "shop.boots": "👢 ブーツ",
    "shop.equipped": "装備中", "shop.equip": "装備する", "shop.purchasing": "購入中...",
    "shop.buy": "購入（{price} G）", "shop.notEnough": "ゴールドが足りません",
    "shop.itemNotFound": "アイテムが見つかりません。", "shop.loginFirst": "先にログインしてください。",
    "shop.equippedItem": "{name}を装備しました！", "shop.notEnoughDetails": "ゴールドが足りません。必要額：{required} G、所持額：{current} G。",
    "shop.purchaseFailed": "購入に失敗しました。時間をおいて再度お試しください。", "shop.purchasedEquipped": "{name}を{price} Gで購入し、装備しました！",
    "settings.title": "設定", "settings.subtitle": "アカウントを管理します。", "settings.account": "アカウント",
    "settings.loadingAccount": "アカウントを読み込んでいます...", "settings.questsCompleted": "達成したクエスト",
    "settings.memberSince": "登録日", "settings.signOut": "ログアウト", "settings.loggingOut": "ログアウト中...",
    "settings.loggingOutEverywhere": "すべての端末からログアウト中...", "settings.logoutAll": "すべての端末からログアウト",
    "settings.logoutError": "ログアウトできませんでした。もう一度お試しください。", "settings.about": "このアプリについて",
    "settings.language": "表示言語", "settings.languageHelp": "QuestForge全体で使用する言語を選択できます。",
    "profile.title": "キャラクタープロフィール", "profile.subtitle": "あなたのRPGキャラクター", "profile.beginner": "駆け出しの冒険者",
    "profile.mana": "マナ", "profile.equipment": "装備", "profile.achievements": "実績",
    "profile.heroAlt": "勇者", "profile.firstQuest": "初めてのクエスト", "profile.streak": "7日連続達成",
    "profile.studyMaster": "学習マスター", "profile.weapon": "武器", "profile.shield": "盾",
    "profile.accessory": "アクセサリー", "profile.boots": "ブーツ",
    "login.checking": "ログイン状態を確認しています...", "login.brandLine": "ここから冒険が始まります。",
    "login.title": "おかえりなさい", "login.description": "冒険に戻り、クエストを続けて、一日ずつ伝説を築きましょう。",
    "login.emailPlaceholder": "メールアドレスを入力", "login.passwordPlaceholder": "パスワードを入力",
    "login.forgot": "パスワードをお忘れですか？", "login.submit": "ログイン", "login.submitting": "冒険の世界に入っています...",
    "login.newPlayer": "新しい冒険者ですか？", "login.createAccount": "アカウントを作成", "login.footer": "習慣を鍛え、人生をレベルアップ。",
    "signup.brandLine": "冒険を始めましょう。", "signup.title": "アカウントを作成",
    "signup.description": "新しい習慣を身につけ、クエストを達成し、報酬を獲得してQuestForgeの冒険を始めましょう。",
    "signup.usernamePlaceholder": "プレイヤー名を入力", "signup.emailPlaceholder": "メールアドレスを入力",
    "signup.passwordPlaceholder": "6文字以上で入力", "signup.submit": "アカウントを作成",
    "signup.submitting": "キャラクターを作成しています...", "signup.existing": "すでにアカウントをお持ちですか？", "signup.login": "ログイン",
    "signup.footer": "習慣を鍛え、人生をレベルアップ。",
    "auth.validationLogin": "有効なメールアドレスと6文字以上のパスワードを入力してください。",
    "auth.validationSignup": "ユーザー名、有効なメールアドレス、6文字以上のパスワードを入力してください。",
    "auth.noSession": "セッションを取得できませんでした。もう一度ログインしてください。", "auth.signupSuccess": "アカウントを作成しました。確認メールを確認して、アカウントを有効にしてください。",
    "auth.genericError": "エラーが発生しました。もう一度お試しください。", "auth.confirmEmail": "アカウントを作成しました。確認メールをご確認ください。",
    "difficulty.Easy": "簡単", "difficulty.Medium": "普通", "difficulty.Hard": "難しい",
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translator;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);
const STORAGE_KEY = "questforge_language";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const savedLanguage = saved === "en" || saved === "ja" ? saved : null;
    const restore = savedLanguage
      ? window.setTimeout(() => setLanguageState(savedLanguage), 0)
      : undefined;

    let alive = true;
    const loadProfileLanguage = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !alive) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("language")
        .eq("id", user.id)
        .maybeSingle();
      if (error) {
        console.warn("Could not load saved language preference. Apply the language SQL migration if it has not been run.", error.message);
      }
      const savedLanguage = data?.language === "en" || data?.language === "ja"
        ? data.language
        : user.user_metadata?.language;
      if (alive && (savedLanguage === "en" || savedLanguage === "ja")) {
        setLanguageState(savedLanguage);
        localStorage.setItem(STORAGE_KEY, savedLanguage);
      }
    };

    void loadProfileLanguage();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(() => void loadProfileLanguage(), 0);
    });
    return () => {
      alive = false;
      if (restore !== undefined) window.clearTimeout(restore);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    localStorage.setItem(STORAGE_KEY, nextLanguage);
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase
        .from("profiles")
        .update({ language: nextLanguage })
        .eq("id", user.id);
      if (error) console.warn("Language changed locally, but could not save it to the profile:", error.message);
      const { error: metadataError } = await supabase.auth.updateUser({ data: { language: nextLanguage } });
      if (metadataError) console.warn("Could not save language to user metadata:", metadataError.message);
    })();
  }, []);

  const t = useCallback<Translator>((key, values) => {
    const template = messages[language][key] ?? messages.en[key] ?? key;
    if (!values) return template;
    return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
