import { NextRequest, NextResponse } from "next/server";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";
import { buildLiveApproachPrompt } from "@/lib/prompts/practice-and-live";
import { Attendee, StudentProfile } from "@/types";

interface FlowStep {
  cue: string;
  statement: string;
}

interface LiveApproachResponse {
  vibeBadge: string;
  readTheRoom: string;
  opener: string;
  pivot: string;
  exit: string;
  flow?: {
    opening?: FlowStep;
    exploration?: FlowStep;
    connection?: FlowStep;
    opportunity?: FlowStep;
    closing?: FlowStep;
  };
}

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Connect your free Gemini API key on the Discover page for live AI situational coaching!",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const attendee = body.attendee as Attendee | undefined;
    const profile = body.profile as StudentProfile | undefined;
    const situation = String(body.situation || "").trim();

    if (!attendee || !profile || !situation) {
      return NextResponse.json(
        { error: "Missing attendee, profile, or situation." },
        { status: 400 }
      );
    }

    const prompt = buildLiveApproachPrompt(attendee, profile, situation);
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.6,
        responseMimeType: "application/json",
      },
    });

    const tip = extractJsonObject<LiveApproachResponse>(response.text || "");
    return NextResponse.json({ tip });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not generate live tip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
