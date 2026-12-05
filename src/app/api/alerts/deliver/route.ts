import { NextRequest, NextResponse } from "next/server";
import {
  isTwilioConfigured,
  sendTwilioSms,
  triggerTwilioRescueCall,
} from "@/lib/twilio";

/**
 * Delivers a real Twilio SMS or Simulated Phone Ring immediately.
 * Called either directly when the in-app timer finishes, OR by Upstash QStash
 * after a 5-minute / multi-day cloud delay!
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kind = String(body.kind || "breather"); // "breather" | "lockscreen_flow" | "reconnect"
    const to = String(body.phoneNumber || "").trim();
    const mode = body.mode === "call" ? "call" : "sms";
    const studentName = String(body.studentName || "there").split(" ")[0];
    const attendeeName = String(body.attendeeName || "your contact");
    const customMessage = String(body.message || "").trim();

    if (!isTwilioConfigured()) {
      return NextResponse.json({
        delivered: false,
        simulated: true,
        message:
          "Twilio keys not connected yet — showing in-app simulation preview.",
      });
    }

    if (!to) {
      return NextResponse.json(
        { error: "Add your phone number in My Profile to receive real SMS/calls." },
        { status: 400 }
      );
    }

    if (kind === "breather" && mode === "call") {
      const result = await triggerTwilioRescueCall(to, studentName, attendeeName);
      return NextResponse.json({
        delivered: true,
        mode: "call",
        sid: result.sid,
      });
    }

    const smsBody =
      customMessage ||
      (kind === "reconnect"
        ? `🌿 minglr Follow-Up Nudge: Time to reconnect with ${attendeeName}! Open minglr → Contacts to copy your drafted LinkedIn note.`
        : `🌿 minglr 5m Check-In (${attendeeName}): Need a gentle excuse to grab water or step away? You're doing great!`);

    const result = await sendTwilioSms(to, smsBody);
    return NextResponse.json({
      delivered: true,
      mode: "sms",
      sid: result.sid,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to deliver Twilio alert.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
