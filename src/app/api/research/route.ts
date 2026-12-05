import { NextRequest, NextResponse } from "next/server";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";
import { buildResearchBriefPrompt } from "@/lib/prompts/research-brief";
import { Attendee, PersonalityVibe, StudentProfile } from "@/types";

interface ResearchPatch {
  whyMeet?: string[];
  connectorBridge?: string;
  recentNews?: string;
  photoUrl?: string;
  personalityVibe?: PersonalityVibe;
  vibeCue?: string;
  openers?: {
    casual?: string;
    balanced?: string;
    formal?: string;
  };
  conversationFlow?: {
    opening?: string;
    exploration?: string;
    connection?: string;
    opportunity?: string;
    closing?: string;
  };
}

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Your GEMINI_API_KEY isn't set yet! Paste your free key from https://aistudio.google.com/apikey into .env.local and restart the dev server.",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const attendee = body.attendee as Attendee | undefined;
    const profile = body.profile as StudentProfile | undefined;
    const pastedLinkedinBio = body.pastedLinkedinBio as string | undefined;

    if (!attendee || !profile) {
      return NextResponse.json(
        { error: "Missing attendee or profile data." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const prompt = buildResearchBriefPrompt(
      attendee,
      profile,
      pastedLinkedinBio
    );

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.35,
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text || "";
    const parsed = extractJsonObject<ResearchPatch>(rawText);

    // Extract verified Google Search source links from grounding metadata
    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: { title: string; url: string }[] = [];
    const seen = new Set<string>();

    for (const chunk of chunks) {
      const web = chunk?.web;
      if (web?.uri && !seen.has(web.uri)) {
        seen.add(web.uri);
        sources.push({
          title: web.title || new URL(web.uri).hostname,
          url: web.uri,
        });
      }
    }

    const vibe: PersonalityVibe =
      parsed.personalityVibe === "casual" ||
      parsed.personalityVibe === "balanced" ||
      parsed.personalityVibe === "formal"
        ? parsed.personalityVibe
        : attendee.personalityVibe;

    // Verify any discovered public headshot URL actually resolves to an image
    let verifiedPhotoUrl = attendee.photoUrl;
    if (
      parsed.photoUrl &&
      /^https?:\/\//i.test(parsed.photoUrl) &&
      !parsed.photoUrl.includes("linkedin.com")
    ) {
      try {
        const head = await fetch(parsed.photoUrl, {
          method: "HEAD",
          signal: AbortSignal.timeout(4000),
        });
        const ct = head.headers.get("content-type") || "";
        if (head.ok && ct.startsWith("image/")) {
          verifiedPhotoUrl = parsed.photoUrl.trim();
        }
      } catch {
        // ignore unreachable image
      }
    }

    const patch: Partial<Attendee> = {
      ...(verifiedPhotoUrl ? { photoUrl: verifiedPhotoUrl } : {}),
      whyMeet:
        Array.isArray(parsed.whyMeet) && parsed.whyMeet.length > 0
          ? parsed.whyMeet
          : attendee.whyMeet,
      connectorBridge:
        parsed.connectorBridge?.trim() || attendee.connectorBridge,
      recentNews: parsed.recentNews?.trim() || attendee.recentNews,
      personalityVibe: vibe,
      vibeCue: parsed.vibeCue?.trim() || attendee.vibeCue,
      openers: {
        casual: parsed.openers?.casual?.trim() || attendee.openers.casual,
        balanced: parsed.openers?.balanced?.trim() || attendee.openers.balanced,
        formal: parsed.openers?.formal?.trim() || attendee.openers.formal,
      },
      conversationFlow: {
        opening:
          parsed.conversationFlow?.opening?.trim() ||
          attendee.conversationFlow.opening,
        exploration:
          parsed.conversationFlow?.exploration?.trim() ||
          attendee.conversationFlow.exploration,
        connection:
          parsed.conversationFlow?.connection?.trim() ||
          attendee.conversationFlow.connection,
        opportunity:
          parsed.conversationFlow?.opportunity?.trim() ||
          attendee.conversationFlow.opportunity,
        closing:
          parsed.conversationFlow?.closing?.trim() ||
          attendee.conversationFlow.closing,
      },
      researchedLive: true,
      groundingSources: sources.slice(0, 5),
    };

    return NextResponse.json({ patch });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Live Google research failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
