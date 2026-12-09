import type { Sent } from "./mail";

export type Text = { to: string; body: string };

// Twilio's Messages API. Without all three settings nothing is sent, so preview and local builds never text
// real people. TWILIO_FROM is the sending number (+1...) or a Messaging Service id (MG...).
export async function sendText(text: Text): Promise<Sent> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const auth = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (!sid || !auth || !from) return { ok: false, reason: "not configured" };
  const body = new URLSearchParams({ To: text.to, Body: text.body, [from.startsWith("MG") ? "MessagingServiceSid" : "From"]: from });
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${sid}:${auth}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? { ok: true } : { ok: false, reason: "failed" };
  } catch (error) {
    console.error("Twilio unavailable", error);
    return { ok: false, reason: "failed" };
  }
}
