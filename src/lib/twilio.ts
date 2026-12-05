/**
 * Lightweight Twilio + Upstash QStash helper (zero heavy SDK dependencies,
 * works identically on localhost and Vercel Serverless!).
 */

export function isTwilioConfigured(): boolean {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_PHONE_NUMBER?.trim();
  return Boolean(
    sid &&
      token &&
      from &&
      sid.startsWith("AC") &&
      token.length > 10 &&
      from.startsWith("+")
  );
}

export function isQStashConfigured(): boolean {
  const token = process.env.QSTASH_TOKEN?.trim();
  return Boolean(token && token.length > 15 && !token.includes("your_qstash"));
}

/**
 * Normalizes phone numbers like "+65 9123 4567" -> "+6591234567"
 */
export function normalizePhoneNumber(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!cleaned.startsWith("+")) {
    return `+${cleaned}`;
  }
  return cleaned;
}

export async function sendTwilioSms(toRaw: string, body: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
  const token = process.env.TWILIO_AUTH_TOKEN!.trim();
  const from = normalizePhoneNumber(process.env.TWILIO_PHONE_NUMBER!.trim());
  const to = normalizePhoneNumber(toRaw);

  const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
  const params = new URLSearchParams({
    From: from,
    To: to,
    Body: body,
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data?.message || `Twilio SMS failed (status ${res.status}).`
    );
  }
  return { sid: data.sid as string, status: data.status as string };
}

export async function triggerTwilioRescueCall(
  toRaw: string,
  studentFirstName: string,
  attendeeName: string
) {
  const sid = process.env.TWILIO_ACCOUNT_SID!.trim();
  const token = process.env.TWILIO_AUTH_TOKEN!.trim();
  const from = normalizePhoneNumber(process.env.TWILIO_PHONE_NUMBER!.trim());
  const to = normalizePhoneNumber(toRaw);

  const safeName = studentFirstName.replace(/[<>&"']/g, "");
  const safePerson = attendeeName.replace(/[<>&"']/g, "");

  // Realistic, calm spoken TwiML script if the student answers the rescue call!
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Pause length="1"/>
  <Say voice="Polly.Joanna">Hey ${safeName}, this is your five minute minglr breather call from your chat with ${safePerson}. Take a calm breath. If you want an easy excuse to step away, you can say something urgent just came up with your study group. Otherwise, just hang up and keep enjoying the conversation. You are doing great!</Say>
</Response>`;

  const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
  const params = new URLSearchParams({
    From: from,
    To: to,
    Twiml: twiml,
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data?.message || `Twilio Call failed (status ${res.status}).`
    );
  }
  return { sid: data.sid as string, status: data.status as string };
}

/**
 * Schedules a delayed cloud callback via Upstash QStash (works even when the phone is locked!).
 */
export async function scheduleQStashCallback(
  targetUrl: string,
  payload: Record<string, unknown>,
  delaySeconds: number
) {
  const token = process.env.QSTASH_TOKEN!.trim();
  const publishUrl = `https://qstash.upstash.io/v2/publish/${targetUrl}`;

  const res = await fetch(publishUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Upstash-Delay": `${Math.max(1, Math.round(delaySeconds))}s`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`QStash scheduling failed: ${text}`);
  }
  return res.json();
}
