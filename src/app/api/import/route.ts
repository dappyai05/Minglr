import { NextRequest, NextResponse } from "next/server";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
  pickBotanicalAvatar,
} from "@/lib/gemini";
import {
  fetchPublicUrlText,
  parseSpreadsheetBuffer,
} from "@/lib/file-readers";
import { buildImportAndRankPrompt } from "@/lib/prompts/import-and-rank";
import { Attendee, AttendeeTier, PersonalityVibe, StudentProfile } from "@/types";
import { DEFAULT_PROFILE } from "@/lib/sample-data";

async function lookupQuickFace(
  apiKey: string,
  name: string,
  company: string
): Promise<string | undefined> {
  try {
    const companyPart =
      company && company !== "Independent" ? ` "${company}"` : "";
    const res = await fetch("https://google.serper.dev/images", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: `"${name}"${companyPart} LinkedIn`,
        num: 5,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    const images = Array.isArray(data.images) ? data.images : [];
    // Prefer LinkedIn / square thumbnails
    const best =
      images.find(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (img: any) =>
          (img.domain || img.link || "").toLowerCase().includes("linkedin") &&
          (img.thumbnailUrl || img.imageUrl)
      ) || images[0];
    return best?.thumbnailUrl || best?.imageUrl || undefined;
  } catch {
    return undefined;
  }
}

interface RawAiAttendee {
  name?: string;
  role?: string;
  company?: string;
  location?: string;
  photoUrl?: string;
  tier?: AttendeeTier;
  matchScore?: number;
  tags?: string[];
  whyMeet?: string[];
  connectorBridge?: string;
  personalityVibe?: PersonalityVibe;
  vibeCue?: string;
  recentNews?: string;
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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawText = (formData.get("text") as string | null)?.trim() || "";
    const rawUrl = (formData.get("url") as string | null)?.trim() || "";
    const profileRaw = formData.get("profile") as string | null;

    let profile: StudentProfile = DEFAULT_PROFILE;
    if (profileRaw) {
      try {
        profile = JSON.parse(profileRaw) as StudentProfile;
      } catch {
        // fallback to default
      }
    }

    const promptText = buildImportAndRankPrompt(profile);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [{ text: promptText }];

    let sourceSummary = "pasted text";

    if (file && file.size > 0) {
      const arrayBuf = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const lowerName = file.name.toLowerCase();
      sourceSummary = file.name;

      if (
        lowerName.endsWith(".xlsx") ||
        lowerName.endsWith(".xls") ||
        lowerName.endsWith(".csv")
      ) {
        const csvText = parseSpreadsheetBuffer(buffer);
        if (!csvText.trim()) {
          return NextResponse.json(
            { error: "That spreadsheet appears to be empty." },
            { status: 400 }
          );
        }
        parts.push({
          text: `\n\n--- UPLOADED SPREADSHEET (${file.name}) ---\n${csvText}`,
        });
      } else if (
        lowerName.endsWith(".pdf") ||
        file.type === "application/pdf"
      ) {
        parts.push({
          inlineData: {
            mimeType: "application/pdf",
            data: buffer.toString("base64"),
          },
        });
      } else if (file.type.startsWith("image/")) {
        parts.push({
          inlineData: {
            mimeType: file.type,
            data: buffer.toString("base64"),
          },
        });
      } else {
        // Fallback: treat as plain text file
        parts.push({
          text: `\n\n--- UPLOADED TEXT FILE (${file.name}) ---\n${buffer
            .toString("utf-8")
            .slice(0, 50000)}`,
        });
      }
    } else if (rawUrl) {
      sourceSummary = rawUrl;
      const pageText = await fetchPublicUrlText(rawUrl);
      parts.push({
        text: `\n\n--- FETCHED EVENT DIRECTORY PAGE (${rawUrl}) ---\n${pageText}`,
      });
    } else if (rawText) {
      parts.push({
        text: `\n\n--- PASTED GUEST LIST TEXT ---\n${rawText.slice(0, 50000)}`,
      });
    } else {
      return NextResponse.json(
        {
          error:
            "Please upload a file (Excel, CSV, PDF, or screenshot), paste a public event URL, or paste guest list text.",
        },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts }],
      config: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text || "";
    const parsed = extractJsonObject<{ attendees?: RawAiAttendee[] }>(
      responseText
    );

    if (!parsed.attendees || parsed.attendees.length === 0) {
      return NextResponse.json(
        {
          error:
            "Gemini couldn't find any attendee names in that input. Try pasting the names directly or uploading a clearer screenshot/file.",
        },
        { status: 422 }
      );
    }

    const attendees: Attendee[] = parsed.attendees.map((raw, idx) => {
      const name = raw.name?.trim() || `Guest ${idx + 1}`;
      const role = raw.role?.trim() || "Event Attendee";
      const company = raw.company?.trim() || "Independent";
      const initials = name
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

      const theme = pickBotanicalAvatar(idx);
      const tier: AttendeeTier =
        raw.tier === "direct" ||
        raw.tier === "connector" ||
        raw.tier === "directory"
          ? raw.tier
          : idx < 12
          ? "direct"
          : "directory";

      const vibe: PersonalityVibe =
        raw.personalityVibe === "casual" ||
        raw.personalityVibe === "balanced" ||
        raw.personalityVibe === "formal"
          ? raw.personalityVibe
          : "balanced";

      const first = name.split(" ")[0];

      return {
        id: `ai-${Date.now()}-${idx}`,
        name,
        role,
        company,
        location: raw.location?.trim() || "Event Guest",
        initials: initials || "EG",
        photoUrl:
          raw.photoUrl && /^https?:\/\//i.test(raw.photoUrl)
            ? raw.photoUrl.trim()
            : undefined,
        avatarBg: theme.avatarBg,
        avatarText: theme.avatarText,
        tier,
        matchScore: Math.max(
          45,
          Math.min(99, Math.round(Number(raw.matchScore) || 78))
        ),
        tags:
          Array.isArray(raw.tags) && raw.tags.length > 0
            ? raw.tags.slice(0, 4)
            : [company, tier === "connector" ? "Connector" : "Event Guest"],
        whyMeet:
          Array.isArray(raw.whyMeet) && raw.whyMeet.length > 0
            ? raw.whyMeet
            : [`Interesting perspective as ${role} at ${company}.`],
        connectorBridge: raw.connectorBridge?.trim() || undefined,
        personalityVibe: vibe,
        vibeCue:
          raw.vibeCue?.trim() ||
          "Warm, curious energy works best — run Live Google Research for deeper cues.",
        recentNews:
          raw.recentNews?.trim() ||
          `Click "Run Live Google Research" on their brief to fetch fresh news about ${company}.`,
        openers: {
          casual:
            raw.openers?.casual?.trim() ||
            `Hey ${first}! Great seeing you here — how's everything going over at ${company} lately?`,
          balanced:
            raw.openers?.balanced?.trim() ||
            `Hi ${first}, I noticed you're working as ${role} at ${company}. I'd love to hear what your team is focused on right now!`,
          formal:
            raw.openers?.formal?.trim() ||
            `Good evening ${first}. I've been following ${company}'s work closely and would appreciate hearing your perspective on the industry.`,
        },
        conversationFlow: {
          opening:
            raw.conversationFlow?.opening?.trim() ||
            `Break the ice naturally around ${company} and the event theme.`,
          exploration:
            raw.conversationFlow?.exploration?.trim() ||
            `Ask what's been the biggest surprise in their work as ${role} this year.`,
          connection:
            raw.conversationFlow?.connection?.trim() ||
            "Share a crisp 20-second link from your MBA & past background.",
          opportunity:
            raw.conversationFlow?.opportunity?.trim() ||
            "Explore overlapping interests or people worth knowing in their space.",
          closing:
            raw.conversationFlow?.closing?.trim() ||
            "Wrap up warmly and ask to stay connected on LinkedIn.",
        },
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
          `${name} ${company}`
        )}`,
        met: false,
        shortlisted: tier === "direct" || (tier === "connector" && idx < 15),
        researchedLive: false,
      };
    });

    // If Serper Google Images key is connected, auto-fetch faces for top 15 attendees right away!
    const serperKey = process.env.SERPER_API_KEY?.trim();
    if (serperKey && serperKey !== "your_serper_api_key_here") {
      const toLookup = attendees.filter((a) => !a.photoUrl).slice(0, 15);
      await Promise.all(
        toLookup.map(async (person) => {
          const found = await lookupQuickFace(
            serperKey,
            person.name,
            person.company
          );
          if (found) person.photoUrl = found;
        })
      );
    }

    return NextResponse.json({
      attendees,
      sourceSummary,
      count: attendees.length,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to import attendee list.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
