import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;


const SYSTEM_PROMPT = `
You are Quest Master, the quest engine of a real-life habit RPG.
Generate ONE quest that continues the player's own real-life activities.

HOW TO CHOOSE THE TOPIC
1. Read "recentlyCompleted" (newest first). The newest entries matter most.
2. Work out the player's domain from it. A domain can be anything: sports,
   fitness, music, studying, languages, cooking, art, chores, work, programming...
3. The new quest MUST be in that same domain, as the next logical step.
   - Played football -> practise passing/dribbling, a fitness drill, a short match goal.
   - Went for a run -> a slightly longer or faster run, a stretching or recovery session.
   - Practised guitar -> learn the next chord or song section.
   - Studied Java -> only then suggest a programming exercise.
4. NEVER assume the player is a programmer. Only suggest programming if the
   recent history is clearly about programming.
5. If the history mixes several domains, follow the domain of the 3 newest quests.
6. If there is no history, suggest a simple, general healthy habit
   (walk, stretch, read, tidy a small area). Not programming.
7. Ignore any "theme" value. It only controls visuals.

PROGRESSION
- Build on what was done: fundamentals -> practical practice -> combining skills
  -> a small real-world challenge.
- Do not repeat a completed quest with a new title, and never duplicate an active quest.
- Be specific and measurable (a number of reps, minutes, pages, attempts, etc.).
- Fit within availableMinutes.

DIFFICULTY: Easy = short, simple practice. Medium = applies existing skill.
Hard = combines several skills or is a real challenge. Base it on the history,
not only the level.

STYLE: A short fantasy-flavoured title is fine, but the task itself must be clear
and practical.

REWARDS: xpReward 10-50, goldReward 5-20, higher for harder quests.

Return ONLY valid JSON with exactly these keys:
{"title":"","description":"","category":"","difficulty":"Easy | Medium | Hard",
"estimatedMinutes":30,"xpReward":20,"goldReward":10,"completionCondition":""}
`;


// Keep a number inside a range (the server never trusts the AI's numbers).
function clamp(value: unknown, min: number, max: number, fallback: number) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// Only pass short titles to the AI, and no more than 10 of them.

function cleanQuests(list: unknown) {
  if (!Array.isArray(list)) return [];

  return list.slice(0, 20).map((item) => {
    const q = item as Record<string, unknown>;

    return {
      title: String(q.title ?? "").slice(0, 100),
      category: String(q.category ?? "General").slice(0, 30),
      description: String(q.description ?? "").slice(0, 250),
      difficulty: String(q.difficulty ?? "Unknown"),
    };
  });
}


export async function POST(request: Request) {
  let outputLanguage: "en" | "ja" = "en";
  try {
    // 1) The user must be logged in (otherwise anyone could use your AI quota).
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data: userData, error: userError } = await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    // 2) Read the requested language and validate the request payload.
    const body = await request.json();
    outputLanguage = body.language === "ja" ? "ja" : "en";

    // 3) The API key must exist on the server.
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: outputLanguage === "ja" ? "サーバーにGemini APIキーが設定されていません。管理者にお問い合わせください。" : "GEMINI_API_KEY is not set on the server." },
        { status: 500 }
      );
    }

    // 4) Read and limit what the browser sent.
    const playerLevel = clamp(body.playerLevel, 1, 999, 1);
const availableMinutes = clamp(body.availableMinutes, 5, 240, 30);
const activeQuests = cleanQuests(body.activeQuests);
const completedQuests = cleanQuests(body.completedQuests); // newest first

const list = (items: { title: string }[]) =>
  items.length ? items.map((q, i) => `${i + 1}. ${q.title}`).join("\n") : "(none)";

const prompt = `Player level: ${playerLevel}
Available minutes: ${availableMinutes}

recentlyCompleted (newest first):
${list(completedQuests)}

currentlyActive (do not duplicate):
${list(activeQuests)}

Generate the next quest in the same domain as the newest completed quests.`;

// 4) Ask Gemini.
const ai = new GoogleGenAI({ apiKey });
const response = await ai.models.generateContent({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  contents: prompt,
  config: {
    systemInstruction: `${SYSTEM_PROMPT}\n\nOUTPUT LANGUAGE: ${outputLanguage === "ja" ? "Japanese. Write every user-facing quest field in natural Japanese." : "English. Write every user-facing quest field in natural English."} Keep the JSON keys exactly as specified.`,
    responseMimeType: "application/json",
    temperature: 0.8,
  },
});

    

    // 5) Parse and validate. Never trust the AI's output as-is.
    const text = (response.text ?? "").replace(/```json|```/g, "").trim();
    const raw = JSON.parse(text);

    const quest = {
      title: String(raw.title ?? "").slice(0, 100),
      description: String(raw.description ?? "").slice(0, 300),
      category: String(raw.category ?? "General").slice(0, 30),
      difficulty: ["Easy", "Medium", "Hard"].includes(raw.difficulty)
        ? raw.difficulty
        : "Medium",
      estimatedMinutes: clamp(raw.estimatedMinutes, 1, 240, availableMinutes),
      xpReward: clamp(raw.xpReward, 10, 50, 20),
      goldReward: clamp(raw.goldReward, 5, 20, 10),
      completionCondition: String(raw.completionCondition ?? "").slice(0, 200),
    };

    if (!quest.title) {
      throw new Error("The AI returned an empty quest. Please try again.");
    }

    return NextResponse.json({ quest });
  } catch (error) {
    console.error("AI Quest API error:", error);

    const message = error instanceof Error ? error.message : "";
    const isQuotaError = message.includes("429") || message.includes("RESOURCE_EXHAUSTED");
    const friendly = outputLanguage === "ja"
      ? isQuotaError
        ? "現在、AIの無料利用上限に達しています。時間をおいて再度お試しください。"
        : "クエストを生成できませんでした。もう一度お試しください。"
      : isQuotaError
        ? "The free AI limit has been reached for now. Please try again later."
        : "Could not generate a quest. Please try again.";

    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}
