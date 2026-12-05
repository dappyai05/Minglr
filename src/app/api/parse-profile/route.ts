import { NextRequest, NextResponse } from "next/server";
import * as CFB from "cfb";
import {
  extractJsonObject,
  GEMINI_MODEL,
  getGeminiClient,
  isGeminiConfigured,
} from "@/lib/gemini";

function extractDocxText(buffer: Buffer): string {
  const archive = CFB.read(buffer, { type: "buffer" });
  const entry = CFB.find(archive, "word/document.xml");
  if (!entry || !entry.content) {
    throw new Error("Could not read text from that Word (.docx) resume.");
  }
  const xml = Buffer.from(entry.content as Uint8Array).toString("utf-8");
  return xml
    .replace(/<w:p[^>]*>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

interface ParsedProfileResponse {
  name?: string;
  headline?: string;
  background?: string;
  industries?: string[];
  skills?: string[];
  aspirations?: string;
}

export async function POST(req: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Connect your free Gemini API key first so minglr can read your LinkedIn PDF / resume!",
        },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawText = (formData.get("text") as string | null)?.trim() || "";
    const linkedinUrl =
      (formData.get("linkedinUrl") as string | null)?.trim() || "";

    const instruction = `
You are minglr, an MBA career & networking assistant.
Extract the student's professional profile from the provided LinkedIn PDF, Resume/CV, or pasted LinkedIn text/URL.

RETURN STRICT JSON ONLY (no markdown fences, no commentary):
{
  "name": "Full Name",
  "headline": "Short headline (e.g. MBA Candidate · Ex-Strategy Consultant)",
  "background": "2-3 concise, punchy sentences summarizing their work experience & domain expertise",
  "industries": ["Industry1", "Industry2", "Industry3", "Industry4"],
  "skills": ["Skill1", "Skill2", "Skill3", "Skill4", "Skill5"],
  "aspirations": "1-2 sentences describing their likely target roles/direction if mentioned (or leave empty string if not stated)"
}
`.trim();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [{ text: instruction }];
    let useWebSearch = false;

    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const lower = file.name.toLowerCase();

      if (lower.endsWith(".pdf") || file.type === "application/pdf") {
        parts.push({
          inlineData: {
            mimeType: "application/pdf",
            data: buffer.toString("base64"),
          },
        });
      } else if (lower.endsWith(".docx")) {
        const docxText = extractDocxText(buffer);
        parts.push({
          text: `\n\n--- UPLOADED WORD RESUME (${file.name}) ---\n${docxText.slice(
            0,
            40000
          )}`,
        });
      } else if (file.type.startsWith("image/")) {
        parts.push({
          inlineData: {
            mimeType: file.type,
            data: buffer.toString("base64"),
          },
        });
      } else {
        parts.push({
          text: `\n\n--- UPLOADED PROFILE TEXT (${file.name}) ---\n${buffer
            .toString("utf-8")
            .slice(0, 40000)}`,
        });
      }
    } else if (rawText) {
      parts.push({
        text: `\n\n--- PASTED LINKEDIN / BIO TEXT ---\n${rawText.slice(
          0,
          40000
        )}`,
      });
    } else if (linkedinUrl) {
      // LinkedIn blocks direct HTML scraping, so use Gemini Google Search grounding on the public profile URL/slug!
      useWebSearch = true;
      parts.push({
        text: `\n\nUse Google Search to look up the public LinkedIn profile at: ${linkedinUrl}. Extract their verified public name, headline, background, industries, and skills. Do not invent facts if private.`,
      });
    } else {
      return NextResponse.json(
        {
          error:
            "Upload your LinkedIn PDF / Resume, or paste your LinkedIn profile URL or About/Experience text.",
        },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts }],
      config: useWebSearch
        ? { temperature: 0.2, tools: [{ googleSearch: {} }] }
        : { temperature: 0.2, responseMimeType: "application/json" },
    });

    const parsed = extractJsonObject<ParsedProfileResponse>(
      response.text || ""
    );

    return NextResponse.json({
      profilePatch: {
        ...(parsed.name?.trim() ? { name: parsed.name.trim() } : {}),
        ...(parsed.headline?.trim() ? { headline: parsed.headline.trim() } : {}),
        ...(parsed.background?.trim()
          ? { background: parsed.background.trim() }
          : {}),
        ...(Array.isArray(parsed.industries) && parsed.industries.length > 0
          ? { industries: parsed.industries.slice(0, 6) }
          : {}),
        ...(Array.isArray(parsed.skills) && parsed.skills.length > 0
          ? { skills: parsed.skills.slice(0, 8) }
          : {}),
        ...(parsed.aspirations?.trim()
          ? { aspirations: parsed.aspirations.trim() }
          : {}),
        ...(linkedinUrl ? { linkedinProfileUrl: linkedinUrl } : {}),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Couldn't read that profile. Tip: on LinkedIn, click 'Resources → Save to PDF' and drop that PDF right here!";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
