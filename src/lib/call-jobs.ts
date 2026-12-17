import "server-only";
import { creditEmail, escape, nudgeEmail, reminderEmail, sendLink } from "./call-messages";
import { afterDays, claimUrl, creditCode, isExpired, linkFor, pieceColour, RULES, type Call, type CallStore, type Claim } from "./calls";
import { sendEmail } from "./mail";
import { getProduct, stockKey } from "./products";
import { getCatalog, type Catalog } from "./shopify";
import { createGiftCard, createGiftOrder } from "./shopify-admin";

const extraLines = (claim: Claim) => Object.entries(claim.extras ?? {}).map(([name, size]) => `${name}, size ${size}`);

const HOUR = 60 * 60 * 1000;

function ownerEmail(call: Call, order: string) {
  const claim = call.claim!;
  const a = claim.address;
  const pieces = call.pieces.map((p, i) => `${getProduct(p.slug)?.name ?? p.slug}, ${pieceColour(call, i)}, size ${claim.sizes[i]}`);
  const next = order === "manual" ? "The Shopify order could not be made automatically. Create it by hand in Shopify with these items and this address." : `Shopify order ${order} is ready to ship.`;
  const lines = [`${call.recipientName} claimed their Call from ${call.senderName}.`, "", ...pieces, ...extraLines(claim), `Tier: ${call.tier}`, `Paid with order ${call.orderId || "unknown"}`, "", next, "", "Ship to:", a.name, a.line1, ...(a.line2 ? [a.line2] : []), `${a.city}, ${a.state} ${a.zip}`];
  const text = lines.join("\n");
  return { subject: `Ship a Call: ${call.recipientName}, ${pieces.length} piece${pieces.length === 1 ? "" : "s"}`, text, html: `<pre style="font-family:Arial,sans-serif;font-size:15px">${escape(text)}</pre>` };
}

// After a claim: make the $0 Shopify order for the pieces, then tell the owner. Called by claimCall and, for
// a claim whose owner email failed, again by the daily job. The order is attempted only once ("manual" after a
// failure), so a retry can never make a second order for pieces the owner already shipped by hand.
export async function claimed(call: Call, store: CallStore, catalog?: Catalog | null): Promise<void> {
  if (call.status !== "claimed" || !call.claim) return;
  let claim = call.claim;
  if (!claim.orderId) {
    const live = catalog === undefined ? await getCatalog() : catalog;
    const variantIds = call.pieces.map((p, i) => live?.[p.slug]?.variants?.[stockKey(pieceColour(call, i), claim.sizes[i])]);
    const made = variantIds.every(Boolean)
      ? await createGiftOrder({ variantIds: variantIds as string[], address: claim.address, extras: extraLines(claim), callId: call.id, paidOrder: call.orderId, from: call.senderName, to: call.recipientName })
      : null;
    claim = { ...claim, orderId: made?.ok ? made.value.name : "manual" };
    await store.update(call.id, { claim });
  }
  const owner = process.env.OWNER_EMAIL;
  if (!owner) return;
  const sent = await sendEmail({ to: owner, ...ownerEmail({ ...call, claim }, claim.orderId!) });
  if (sent.ok) await store.update(call.id, { claim: { ...claim, notified: true } });
  else console.error("Claim saved but the owner email was not sent; the daily job retries", call.id);
}

// Day 90: the full amount becomes a Shopify gift card that never expires, emailed to the sender.
async function credit(call: Call, store: CallStore, now: Date): Promise<void> {
  const code = creditCode(call.id);
  if (!code) return;
  let credit = call.credit;
  if (!credit) {
    if (call.paidCents <= 0) return console.error("An expired Call has no paid amount to credit", call.id);
    const card = await createGiftCard(code, call.paidCents, `Unclaimed Send a Call ${call.id}, paid with order ${call.orderId}`);
    if (!card.ok) return console.error("Store credit not issued yet; the daily job retries", call.id, card.reason);
    credit = { giftCardId: card.value.id, issuedAt: now.toISOString(), emailed: false };
    await store.update(call.id, { credit });
  }
  const sent = await sendEmail({ to: call.senderEmail, ...creditEmail(call, code) });
  if (sent.ok) await store.update(call.id, { credit: { ...credit, emailed: true } });
}

async function open(call: Call, store: CallStore, now: Date): Promise<void> {
  const link = linkFor(call.id);
  if (!link) return;
  const url = claimUrl(link.token);
  const stamp = () => new Date().toISOString();
  if (!call.deliveredAt) {
    const sent = await sendLink(call, url);
    if (sent.ok) await store.update(call.id, { deliveredAt: stamp() });
    return;
  }
  const since = now.getTime() - Date.parse(call.sentAt);
  if (!call.remindedAt && since >= RULES.reminderHours * HOUR) {
    const sent = await sendEmail({ to: call.recipientEmail, ...reminderEmail(call, url) });
    if (sent.ok) await store.update(call.id, { remindedAt: stamp() });
  }
  if (!call.nudgedAt && now >= afterDays(call.sentAt, RULES.nudgeDays)) {
    const sent = await sendEmail({ to: call.senderEmail, ...nudgeEmail(call) });
    if (sent.ok) await store.update(call.id, { nudgedAt: stamp() });
  }
}

// The daily job (vercel.json). Every step checks what already happened, so running it twice changes nothing.
export async function runCallJobs(store: CallStore, now = new Date()): Promise<{ checked: number; failed: number }> {
  const calls = await store.due();
  let catalog: Catalog | null | undefined;
  let failed = 0;
  for (const call of calls) {
    try {
      if (call.status === "sent" && isExpired(call, now)) {
        if (await store.expire(call.id, now)) await credit({ ...call, status: "expired" }, store, now);
      } else if (call.status === "sent") await open(call, store, now);
      else if (call.status === "expired") await credit(call, store, now);
      else if (call.status === "claimed") {
        if (catalog === undefined && !call.claim?.orderId) catalog = await getCatalog();
        await claimed(call, store, catalog);
      }
    } catch (error) {
      failed++;
      console.error("Call job failed", call.id, error);
    }
  }
  return { checked: calls.length, failed };
}
