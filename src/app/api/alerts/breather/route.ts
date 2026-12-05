import { NextRequest, NextResponse } from "next/server";
import {
  isQStashConfigured,
  isTwilioConfigured,
  scheduleQStashCallback,
  sendTwilioSms,
} from "@/lib/twilio";

/**
 * Called the instant the user taps "Conversation Starting" or starts a 5m Breather:
 * 1. If `sendLockScreenFlow` is true and Twilio is configured, immediately sends a
 *    compact 5-step flow cheat-sheet SMS right to the user's lock screen & watch!
 * 2. If Upstash QStash is configured (and we're on a public HTTPS URL like Vercel),
 *    schedules the 5-minute cloud breather callback so it fires even if the phone is locked!
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phoneNumber = String(body.phoneNumber || "").trim();
    const studentName = String(body.studentName || "there");
    const attendeeName = String(body.attendeeName || "your contact");
    const mode = body.mode === "call" ? "call" : "sms";
    const delaySeconds = Number(body.delaySeconds) || 300;
    const sendLockScreenFlow = Boolean(body.sendLockScreenFlow);
    const flowLines = (body.flowLines || []) as string[];

    const twilioReady = isTwilioConfigured();
    const qstashReady = isQStashConfigured();

    let lockScreenSent = false;
    let cloudScheduled = false;

    if (twilioReady && phoneNumber && sendLockScreenFlow && flowLines.length > 0) {
      const compactSms = [
        `🌿 minglr · ${attendeeName}`,
        ...flowLines.slice(0, 5),
      ]
        .join("\n")
        .slice(0, 620);

      await sendTwilioSms(phoneNumber, compactSms);
      lockScreenSent = true;
    }

    // Schedule cloud breather via QStash when deployed to public https:// (Vercel)
    const origin = req.nextUrl.origin;
    const isPublicHttps =
      origin.startsWith("https://") && !origin.includes("localhost");

    if (twilioReady && qstashReady && isPublicHttps && phoneNumber) {
      await scheduleQStashCallback(
        `${origin}/api/alerts/deliver`,
        {
          kind: "breather",
          phoneNumber,
          studentName,
          attendeeName,
          mode,
        },
        delaySeconds
      );
      cloudScheduled = true;
    }

    return NextResponse.json({
      ok: true,
      twilioReady,
      lockScreenSent,
      cloudScheduled,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not arm breather alert.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
