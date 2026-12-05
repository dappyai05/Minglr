import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const ALLOWED_KEYS = new Set([
  "GEMINI_API_KEY",
  "SERPER_API_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_PHONE_NUMBER",
  "QSTASH_TOKEN",
]);

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "API keys are managed via hosting settings in production." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();

    // Support saving either a single key or a batch of keys ({ entries: { KEY: val } })
    const entries: Record<string, string> = {};
    if (body.entries && typeof body.entries === "object") {
      for (const [k, v] of Object.entries(body.entries)) {
        if (ALLOWED_KEYS.has(k)) {
          entries[k] = String(v || "").trim();
        }
      }
    } else {
      const keyName = ALLOWED_KEYS.has(body.keyName)
        ? String(body.keyName)
        : "GEMINI_API_KEY";
      entries[keyName] = String(body.apiKey || "").trim();
    }

    const keysToWrite = Object.keys(entries);
    if (keysToWrite.length === 0) {
      return NextResponse.json(
        { error: "No valid key provided." },
        { status: 400 }
      );
    }

    for (const [k, val] of Object.entries(entries)) {
      if (!val || val.length < 10) {
        return NextResponse.json(
          { error: `Please paste a valid value for ${k}.` },
          { status: 400 }
        );
      }
      if (k === "NEXT_PUBLIC_SUPABASE_URL" && !val.startsWith("https://")) {
        return NextResponse.json(
          {
            error:
              "Your Supabase Project URL should start with https:// (e.g. https://xyz.supabase.co).",
          },
          { status: 400 }
        );
      }
    }

    const envPath = path.join(process.cwd(), ".env.local");
    let existing = "";
    try {
      existing = await fs.readFile(envPath, "utf-8");
    } catch {
      existing = "";
    }

    const lines = existing
      .split(/\r?\n/)
      .filter((line) => !keysToWrite.some((k) => line.startsWith(`${k}=`)));

    for (const [k, val] of Object.entries(entries)) {
      lines.push(`${k}=${val}`);
      process.env[k] = val;
    }

    const nextContent =
      lines
        .filter((l, i, arr) => !(l === "" && i === arr.length - 1))
        .join("\n") + "\n";

    await fs.writeFile(envPath, nextContent, "utf-8");

    return NextResponse.json({
      ok: true,
      savedKeys: keysToWrite,
      requiresRestart: keysToWrite.some((k) => k.startsWith("NEXT_PUBLIC_")),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save configuration.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
