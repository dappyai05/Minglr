import { NextRequest, NextResponse } from "next/server";
import {
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";
import { buildRoleplayPrompt } from "@/lib/prompts/practice-and-live";
import { Attendee, StudentProfile } from "@/types";

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Connect your free Gemini API key on the Discover page to enable live AI roleplay!",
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
    const curveball = Boolean(body.curveball);

    if (!attendee || !profile) {
      return NextResponse.json(
        { error: "Missing attendee or profile." },
        { status: 400 }
      );
    }

    const systemInstruction = buildRoleplayPrompt(attendee, profile, curveball);
    const historyLines = messages
      .map((m) =>
        m.sender === "user"
          ? `${profile.name}: ${m.text}`
          : `${attendee.name}: ${m.text}`
      )
      .join("\n");

    const prompt = `${systemInstruction}\n\n--- CONVERSATION SO FAR ---\n${
      historyLines || "(Conversation just started — greet the student naturally!)"
    }\n\nNow respond as ${attendee.name}:`;

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.75,
      },
    });

    const reply = (response.text || "").trim().replace(/^["']|["']$/g, "");
    return NextResponse.json({
      reply:
        reply ||
        `That's really interesting! Tell me a bit more about what drew you to that space.`,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not generate roleplay reply.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
