import { NextRequest, NextResponse } from "next/server";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";
import { buildVoiceNotePrompt } from "@/lib/prompts/voice-note";
import { Attendee, ContactRecord, StudentProfile } from "@/types";
import { DEFAULT_PROFILE } from "@/lib/sample-data";

interface StructuredVoiceNote {
  name?: string;
  role?: string;
  company?: string;
  rawVoiceTranscript?: string;
  summaryBullets?: string[];
  linkedinMessage?: string;
  followUpAction?: string;
  reconnectDate?: string;
}

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Connect your free Gemini API key on the Discover page so Gemini can transcribe and structure your voice notes!",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const textNote = (formData.get("text") as string | null)?.trim() || "";
    const eventTitle =
      (formData.get("eventTitle") as string | null)?.trim() ||
      "Networking Event";
    const profileRaw = formData.get("profile") as string | null;
    const attendeeRaw = formData.get("attendee") as string | null;

    let profile: StudentProfile = DEFAULT_PROFILE;
    if (profileRaw) {
      try {
        profile = JSON.parse(profileRaw) as StudentProfile;
      } catch {
        // fallback
      }
    }

    let attendeeHint:
      | (Pick<Attendee, "name" | "role" | "company"> & { id?: string })
      | undefined;
    if (attendeeRaw) {
      try {
        attendeeHint = JSON.parse(attendeeRaw);
      } catch {
        // ignore
      }
    }

    if ((!audioFile || audioFile.size === 0) && !textNote) {
      return NextResponse.json(
        { error: "Please record a quick voice note or type a few words first." },
        { status: 400 }
      );
    }

    const prompt = buildVoiceNotePrompt(profile, eventTitle, attendeeHint);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [{ text: prompt }];

    if (audioFile && audioFile.size > 0) {
      const buffer = Buffer.from(await audioFile.arrayBuffer());
      const mimeType = audioFile.type || "audio/webm";
      parts.push({
        inlineData: {
          mimeType: mimeType.split(";")[0],
          data: buffer.toString("base64"),
        },
      });
    }

    if (textNote) {
      parts.push({
        text: `\n\n--- STUDENT'S WRITTEN / TRANSCRIBED NOTE ---\n${textNote}`,
      });
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts }],
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const parsed = extractJsonObject<StructuredVoiceNote>(response.text || "");

    const name = parsed.name?.trim() || attendeeHint?.name || "New Contact";
    const role = parsed.role?.trim() || attendeeHint?.role || "Event Guest";
    const company =
      parsed.company?.trim() || attendeeHint?.company || "Independent";

    const contact: ContactRecord = {
      id: `contact-${Date.now()}`,
      attendeeId: attendeeHint?.id,
      name,
      role,
      company,
      eventTitle,
      metAt: "Just now",
      rawVoiceTranscript:
        parsed.rawVoiceTranscript?.trim() ||
        textNote ||
        "Voice note processed by Gemini.",
      summaryBullets:
        Array.isArray(parsed.summaryBullets) && parsed.summaryBullets.length > 0
          ? parsed.summaryBullets
          : ["Great conversation at the event — follow up soon!"],
      linkedinMessage:
        parsed.linkedinMessage?.trim() ||
        `Hi ${name.split(" ")[0]} — really enjoyed meeting you at ${eventTitle}! Would love to stay connected here.`,
      followUpAction:
        parsed.followUpAction?.trim() ||
        `Send a personalized LinkedIn invite within 24 hours.`,
      reconnectDate: parsed.reconnectDate?.trim() || "In 1 week · 9:00 AM",
      reconnectSmsScheduled: true,
      status: "to-send",
    };

    return NextResponse.json({ contact });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not process voice note.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
