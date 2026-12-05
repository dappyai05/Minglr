import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10 && key !== "your_gemini_api_key_here");
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY is missing. Add your free key in .env.local (from https://aistudio.google.com/apikey) and restart the app."
    );
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Safely extracts a JSON object from a Gemini text response
 * (handles optional ```json ... ``` wrappers cleanly).
 */
export function extractJsonObject<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("AI response did not contain valid JSON.");
  }

  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
}

const BOTANICAL_AVATAR_THEMES = [
  { avatarBg: "bg-[#FCEAD2]", avatarText: "text-[#9C4221]" },
  { avatarBg: "bg-[#DCEFE4]", avatarText: "text-[#1B4332]" },
  { avatarBg: "bg-[#FFF3C4]", avatarText: "text-[#8D5B00]" },
  { avatarBg: "bg-[#FBE4DF]", avatarText: "text-[#9B3B2B]" },
  { avatarBg: "bg-[#EFE6D8]", avatarText: "text-[#5C4428]" },
  { avatarBg: "bg-[#E2EFE8]", avatarText: "text-[#2D6A4F]" },
];

export function pickBotanicalAvatar(index: number) {
  return BOTANICAL_AVATAR_THEMES[index % BOTANICAL_AVATAR_THEMES.length];
}
