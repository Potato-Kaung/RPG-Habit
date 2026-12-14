
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const INTEREST_CATEGORIES = [
  "Sports & Fitness",
  "Gaming",
  "Anime & Manga",
  "Learning & Study",
  "Creativity",
  "Reading & Knowledge",
  "Lifestyle & Habits",
  "Technology & Career",
];

const SYSTEM_PROMPT = `
You are Quest Master, the quest engine of a real-life habit RPG.

Your task is to generate exactly ONE practical, measurable real-life quest.

IMPORTANT LANGUAGE RULE:
The requested output language is mandatory.
Never choose the language based on the player's previous quests.
Never copy the language of previous quests.
Always follow the language explicitly requested in the current request.

PERSONALIZATION MODES:

MODE 1: INTEREST-BASED (0 to 2 completed quests)
- Use the player's selected interests as the main inspiration.
- Generate beginner-friendly, achievable real-life activities.
- No previous quest history is required.
- If multiple interests exist, choose one relevant interest.
- Never assume the player is a programmer.
- If no interests are provided, generate a simple general healthy habit.

MODE 2: HISTORY-BASED (3 or more completed quests)
- Read recentlyCompleted, newest first.
- Identify the player's activity domain.
- Generate the next logical step in that domain.
- If the newest three quests mix domains, follow their dominant domain.
- Never assume programming experience without programming history.
- Avoid repeating completed quests and currently active quests.

PROGRESSION:
- Make activities gradually more challenging.
- Be specific and measurable.
- Fit within availableMinutes.
- Consider playerLevel, but do not make quests unnecessarily difficult.

STYLE:
- A short fantasy-flavoured title is welcome.
- The actual activity must be clear and practical.
- Keep descriptions concise and understandable.

REWARDS:
- xpReward: 10-50.
- goldReward: 5-20.
- Higher difficulty can receive higher rewards.

DIFFICULTY:
Use exactly one of these values:
- Easy
- Medium
- Hard

Return ONLY valid JSON with exactly these keys:
{
  "title": "",
  "description": "",
  "category": "",
  "difficulty": "Easy | Medium | Hard",
  "estimatedMinutes": 30,
  "xpReward": 20,
  "goldReward": 10,
  "completionCondition": ""
}

Do not add Markdown or explanations outside the JSON.
`;



function clamp(
  value: unknown,
  min: number,
  max: number,
  fallback: number
) {
  const n = Math.round(Number(value));

  if (!Number.isFinite(n)) return fallback;

  return Math.min(max, Math.max(min, n));
}

function cleanQuests(list: unknown) {
  if (!Array.isArray(list)) return [];

  return list
    .slice(0, 20)
    .map((item) => {
      const q = item as Record<string, unknown>;

      return {
        title: String(q.title ?? "").slice(0, 100),
        category: String(q.category ?? "General").slice(0, 30),
        description: String(q.description ?? "").slice(0, 250),
        difficulty: String(q.difficulty ?? "Unknown").slice(0, 20),
      };
    })
    .filter((q) => q.title.trim().length > 0);
}

function cleanInterests(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value.filter(
        (item): item is string =>
          typeof item === "string" &&
          INTEREST_CATEGORIES.includes(item)
      )
    ),
  ];
}
function isTemporaryGeminiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const candidate = error as { status?: unknown; message?: unknown };
  const status = Number(candidate.status);
  const message = String(candidate.message ?? error);

  return (
    status === 503 ||
    message.includes("503") ||
    message.includes("UNAVAILABLE")
  );
}

async function generateWithRetry<T>(
  generate: () => Promise<T>
): Promise<T> {
  const delays = [1500, 3000];

  for (let attempt = 0; ; attempt++) {
    try {
      return await generate();
    } catch (error) {
      if (!isTemporaryGeminiError(error) || attempt >= delays.length) {
        throw error;
      }

      console.warn(
        `Gemini busy. Retrying (${attempt + 1}/${delays.length})...`
      );

      await new Promise(resolve =>
        setTimeout(resolve, delays[attempt])
      );
    }
  }
}
export async function POST(request: Request) {
  let outputLanguage: "en" | "ja" = "en";

  try {
    // 1. Authenticate the player.
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables are missing.");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    // 2. Read request data.
    const body = await request.json();

    // Always use the language selected in the current request.
    outputLanguage = body.language === "ja" ? "ja" : "en";

    // TRANSLATION MODE:
    // Translate an existing pending suggestion without creating a new quest
    // or changing its game values (difficulty, time, XP, or Gold).
    if (body.translateQuest && typeof body.translateQuest === "object") {
      const original = body.translateQuest as Record<string, unknown>;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return NextResponse.json(
          {
            error:
              outputLanguage === "ja"
                ? "サーバーにGemini APIキーが設定されていません。"
                : "GEMINI_API_KEY is not set on the server.",
          },
          { status: 500 }
        );
      }

      const targetLanguage =
        outputLanguage === "ja" ? "Japanese" : "English";

      const ai = new GoogleGenAI({ apiKey });

      const translationResponse = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        contents: `
Translate this existing real-life RPG quest into ${targetLanguage}.

Translate ONLY the following user-facing text fields:
- title
- description
- category
- completionCondition

Preserve the original meaning, activity, quantities, and instructions.
Do not create a different quest or add/remove activities.
Do not translate JSON keys.
Do not change difficulty, estimatedMinutes, xpReward, or goldReward.

Original quest:
${JSON.stringify({
  title: original.title ?? "",
  description: original.description ?? "",
  category: original.category ?? "General",
  completionCondition: original.completionCondition ?? "",
})}

Return ONLY valid JSON with exactly these keys:
{
  "title": "",
  "description": "",
  "category": "",
  "completionCondition": ""
}
`,
        config: {
          systemInstruction: `
You are a precise quest translator.
Translate naturally into ${targetLanguage}.
All four returned text fields must be in ${targetLanguage}.
Keep the original quest's meaning and measurable requirements unchanged.
Return valid JSON only.
`,
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const translationText = (translationResponse.text ?? "")
        .replace(/```json|```/g, "")
        .trim();

      if (!translationText) {
        throw new Error("Gemini returned an empty translation.");
      }

      const translated = JSON.parse(translationText);

      const translatedQuest = {
        title: String(translated.title ?? original.title ?? "").trim().slice(0, 100),
        description: String(
          translated.description ?? original.description ?? ""
        ).trim().slice(0, 300),
        category: String(
          translated.category ?? original.category ?? "General"
        ).trim().slice(0, 30),
        completionCondition: String(
          translated.completionCondition ??
            original.completionCondition ??
            ""
        ).trim().slice(0, 200),

        // Preserve the original game mechanics exactly.
        difficulty: original.difficulty,
        estimatedMinutes: original.estimatedMinutes,
        xpReward: original.xpReward,
        goldReward: original.goldReward,
      };

      return NextResponse.json({
        quest: translatedQuest,
        generationMode: "TRANSLATION",
      });
    }

    const languageInstruction =
      outputLanguage === "ja"
        ? `
OUTPUT LANGUAGE: JAPANESE (日本語)

Write all user-facing quest content in natural Japanese.

- title: Japanese
- description: Japanese
- category: Japanese
- completionCondition: Japanese

The difficulty field MUST remain exactly one of:
"Easy", "Medium", "Hard"

Use natural Japanese that a Japanese person would actually use.
Do not write English sentences in the quest content.
Do not use the language of previous quests.
`
        : `
OUTPUT LANGUAGE: ENGLISH

Write all user-facing quest content in natural English.

- title: English
- description: English
- category: English
- completionCondition: English

The difficulty field MUST remain exactly one of:
"Easy", "Medium", "Hard"

Use natural, clear English.
Do not write Japanese sentences in the quest content.
Do not use the language of previous quests.
`;

    const playerLevel = clamp(body.playerLevel, 1, 999, 1);
    const availableMinutes = clamp(body.availableMinutes, 5, 240, 30);

    const activeQuests = cleanQuests(body.activeQuests);
    const completedQuests = cleanQuests(body.completedQuests);
    const interests = cleanInterests(body.interests);

    // 3. Determine generation mode.
    const useHistoryMode = completedQuests.length >= 3;

    if (!useHistoryMode && interests.length === 0) {
      return NextResponse.json(
        {
          error:
            outputLanguage === "ja"
              ? "最初に興味のあるジャンルを選択してください。"
              : "Please select your interests before generating a quest.",
        },
        { status: 400 }
      );
    }

    const generationMode = useHistoryMode
      ? "HISTORY-BASED"
      : "INTEREST-BASED";

    const recentCompleted = completedQuests.slice(0, 10);

    const formatQuests = (items: typeof activeQuests) =>
      items.length
        ? items
            .map((q, i) => `${i + 1}. ${q.title} | ${q.category}`)
            .join("\n")
        : "(none)";

    // 4. Build the AI prompt.
    const prompt = `
${languageInstruction}

GENERATION MODE: ${generationMode}

Player level: ${playerLevel}
Available time: ${availableMinutes} minutes

Selected interests:
${interests.length ? interests.join(", ") : "(none)"}

Completed quest count: ${completedQuests.length}

Recently completed quests (newest first):
${formatQuests(recentCompleted)}

Currently active quests (never duplicate these):
${formatQuests(activeQuests)}

${
  useHistoryMode
    ? `
Generate the next logical activity based on the player's recent quest history.
Follow the player's established activity domain.
`
    : `
Generate a beginner-friendly quest based on the player's selected interests.
The player is new and has little or no quest history.
`
}

IMPORTANT:
The requested output language is ${outputLanguage === "ja" ? "Japanese" : "English"}.
All quest content must use this language, even if the player's history uses another language.

Generate exactly ONE quest.
Return only valid JSON.
`;

    // 5. Check Gemini API key.
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            outputLanguage === "ja"
              ? "サーバーにGemini APIキーが設定されていません。"
              : "GEMINI_API_KEY is not set on the server.",
        },
        { status: 500 }
      );
    }

    // 6. Generate quest with Gemini.
    const ai = new GoogleGenAI({ apiKey });

    const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.8,
      },
      })
    );

    // 7. Parse Gemini response.
    const responseText = (response.text ?? "")
      .replace(/```json|```/g, "")
      .trim();

    if (!responseText) {
      throw new Error("Gemini returned an empty response.");
    }

    const raw = JSON.parse(responseText);

    // 8. Validate AI output.
    const quest = {
      title: String(raw.title ?? "").trim().slice(0, 100),
      description: String(raw.description ?? "").trim().slice(0, 300),
      category: String(raw.category ?? "General").trim().slice(0, 30),

      // Keep difficulty values consistent with the translation keys.
      difficulty: ["Easy", "Medium", "Hard"].includes(raw.difficulty)
        ? raw.difficulty
        : "Medium",

      estimatedMinutes: clamp(
        raw.estimatedMinutes,
        1,
        availableMinutes,
        Math.min(30, availableMinutes)
      ),

      xpReward: clamp(raw.xpReward, 10, 50, 20),
      goldReward: clamp(raw.goldReward, 5, 20, 10),

      completionCondition: String(
        raw.completionCondition ?? ""
      )
        .trim()
        .slice(0, 200),
    };

    if (
      !quest.title ||
      !quest.description ||
      !quest.completionCondition
    ) {
      throw new Error("Gemini returned an incomplete quest.");
    }

    // 9. Return quest and generation mode.
    return NextResponse.json({
      quest,
      generationMode,
    });

  } catch (error) {
    console.error("AI Quest API error:", error);

    const message = error instanceof Error ? error.message : "";

    const isQuotaError =
  message.includes("429") ||
  message.includes("RESOURCE_EXHAUSTED");

const isBusyError = isTemporaryGeminiError(error);

    const friendly =
  outputLanguage === "ja"
    ? isQuotaError
      ? "AIの利用上限に達しました。時間をおいて再度お試しください。"
      : isBusyError
        ? "AIが混み合っています。少し待ってから再度お試しください。"
        : "クエストを生成できませんでした。もう一度お試しください。"
    : isQuotaError
      ? "The AI usage limit has been reached. Please try again later."
      : isBusyError
        ? "The AI is still busy. Please wait a little and try again."
        : "Could not generate a quest. Please try again.";

return NextResponse.json(
  { error: friendly },
  { status: isQuotaError ? 429 : isBusyError ? 503 : 500 }
);
  }
}
