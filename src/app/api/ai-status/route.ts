import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/gemini";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isQStashConfigured, isTwilioConfigured } from "@/lib/twilio";

function isSerperConfigured(): boolean {
  const key = process.env.SERPER_API_KEY?.trim();
  return Boolean(key && key.length > 10 && key !== "your_serper_api_key_here");
}

export async function GET() {
  return NextResponse.json({
    configured: isGeminiConfigured(),
    serperConfigured: isSerperConfigured(),
    supabaseConfigured: isSupabaseServerConfigured(),
    twilioConfigured: isTwilioConfigured(),
    qstashConfigured: isQStashConfigured(),
  });
}
