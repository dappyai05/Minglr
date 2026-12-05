import { NextRequest, NextResponse } from "next/server";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";
import { buildCoachingScorecardPrompt } from "@/lib/prompts/practice-and-live";
import { Attendee, PracticeEvaluation, StudentProfile } from "@/types";

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Connect your free Gemini API key on the Discover page to get AI coaching feedback!",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const attendee = body.attendee as Attendee | undefined;
    const profile = body.profile as StudentProfile | undefined;
    const messages = (body.messages || []) as {
      sender: "ai" | "user";
      text: string;
    }[];

    if (!attendee || !profile) {
      return NextResponse.json(
        { error: "Missing attendee or profile." },
        { status: 400 }
      );
    }

    const prompt = buildCoachingScorecardPrompt(attendee, profile, messages);
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.35,
        responseMimeType: "application/json",
      },
    });

    const evaluation = extractJsonObject<PracticeEvaluation>(
      response.text || ""
    );

    return NextResponse.json({ evaluation });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not evaluate conversation.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
