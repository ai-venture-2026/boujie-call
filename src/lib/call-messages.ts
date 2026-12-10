import { afterDays, RULES, type Call } from "./calls";
import { formatPrice, SITE_URL } from "./content";
import { getHelp } from "./help";
import { sendEmail, type Email, type Sent } from "./mail";
import { sendText } from "./sms";

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escape = (s: string) => s.replace(/[&<>"']/g, (c) => entities[c]);

export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
const support = () => getHelp().contactEmail ?? "";

// Every value is escaped before it reaches HTML: names and notes come from shoppers.
type Part = { heading: string; quote?: string; button?: { label: string; url: string }; lines: string[] };
function letter({ heading, quote, button, lines }: Part): Pick<Email, "html" | "text"> {
  const html = `<div style="font-family:Georgia,serif;color:#141014;max-width:520px;margin:0 auto;padding:32px 24px;background:#fdf6f9">
<p style="font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#b8336a">Boujie Call</p>
<h1 style="font-size:28px;font-weight:normal">${escape(heading)}</h1>
${quote ? `<p style="font-size:18px;line-height:1.6;font-style:italic">“${escape(quote)}”</p>\n` : ""}${button ? `<p><a href="${escape(button.url)}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#f2a7c3;color:#141014;text-decoration:none;font-family:Arial,sans-serif">${escape(button.label)}</a></p>\n` : ""}${lines.map((l) => `<p style="font-size:15px;line-height:1.6;color:#6d5f66;font-family:Arial,sans-serif">${escape(l)}</p>`).join("\n")}
</div>`;
  const text = [heading, ...(quote ? [`"${quote}"`] : []), ...(button ? [`${button.label}: ${button.url}`] : []), ...lines].join("\n\n");
  return { html, text };
}

export const linkText = (call: Call, url: string) => `${call.senderName} sent you a Boujie Call. Choose your colour, size and where to send it: ${url} Reply STOP to opt out.`;

export function callEmail(call: Call, url: string): Omit<Email, "to"> {
  return {
    subject: `${call.senderName} sent you a Boujie Call`,
    ...letter({
      heading: `${call.recipientName}, you have a Call from ${call.senderName}.`,
      quote: call.note,
      button: { label: "Claim your gift", url },
      lines: ["Choose your colour and size, and tell us where to send it. The link is yours alone."],
    }),
  };
}

// The "voicemail": one nudge 48 hours after the text, not a deadline.
export function reminderEmail(call: Call, url: string): Omit<Email, "to"> {
  return {
    subject: `Your Call from ${call.senderName} is waiting`,
    ...letter({
      heading: `${call.recipientName}, ${call.senderName} is still waiting to hear your colour and size.`,
      quote: call.note,
      button: { label: "Claim your gift", url },
      lines: [`Choose your colour, size and where to send it by ${longDate(call.expiresAt)}. The link is yours alone.`],
    }),
  };
}

// Day 75, to the sender. Resending or redirecting goes through support until the sender page exists.
export function nudgeEmail(call: Call): Omit<Email, "to"> {
  return {
    subject: `${call.recipientName} hasn't claimed your Call yet`,
    ...letter({
      heading: `Your Call to ${call.recipientName} hasn't been picked up yet.`,
      lines: [
        `Their link stays open until ${longDate(call.expiresAt)}. If it isn't claimed by then, the full amount comes back to you as store credit that never expires.`,
        `To resend it, or send it to someone else instead, email ${support()} and we'll take care of it.`,
      ],
    }),
  };
}

export function creditEmail(call: Call, code: string): Omit<Email, "to"> {
  return {
    subject: `Your Call to ${call.recipientName} is now store credit`,
    ...letter({
      heading: `${formatPrice(call.paidCents)} in store credit, for you.`,
      button: { label: "Shop Boujie Call", url: `${SITE_URL}/shop` },
      lines: [
        `${call.recipientName} didn't claim your Call within ${RULES.claimDays} days, so the full amount is yours to spend in our store.`,
        `Your code: ${code}`,
        "Enter it at checkout. It never expires, and it can be used on anything in the store.",
      ],
    }),
  };
}

export const linkExpiry = (sentAt: string) => afterDays(sentAt, RULES.claimDays).toISOString();

// Decision 0001: the link goes by text; email stands in until Twilio is set up. A text that fails
// is retried by the daily job, not swapped for an email, so nobody gets the link twice.
export async function sendLink(call: Call, url: string, channels = { text: sendText, email: sendEmail }): Promise<Sent> {
  if (call.recipientPhone) {
    const sent = await channels.text({ to: call.recipientPhone, body: linkText(call, url) });
    if (sent.ok || sent.reason !== "not configured") return sent;
  }
  return channels.email({ to: call.recipientEmail, ...callEmail(call, url) });
}
