import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCallStore } from "./call-store";
import { sendLink, linkExpiry } from "./call-messages";
import { claimUrl, linkFor } from "./calls";

// Shopify signs each webhook body with the secret shown under Settings, Notifications, Webhooks.
export function verifyShopify(body: string, signature: string | null, secret = process.env.SHOPIFY_WEBHOOK_SECRET): boolean {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(body, "utf8").digest();
  const given = Buffer.from(signature, "base64");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Order = { admin_graphql_api_id?: unknown; name?: unknown; total_price?: unknown; line_items?: { properties?: { name?: unknown; value?: unknown }[] }[] };

// The Call id travels on the box line as the hidden "_call" property.
export const callIdOf = (order: Order): string | null => {
  for (const line of Array.isArray(order.line_items) ? order.line_items : []) {
    const found = (Array.isArray(line?.properties) ? line.properties : []).find((p) => p?.name === "_call");
    if (typeof found?.value === "string") return found.value;
  }
  return null;
};

// HTTP status for Shopify: 401 for a bad signature, 503 to make Shopify retry later, 200 once handled or not ours.
export async function callPaid(body: string, signature: string | null, now = new Date()): Promise<number> {
  if (!verifyShopify(body, signature)) return 401;
  let order: Order;
  try {
    order = JSON.parse(body);
  } catch {
    return 200;
  }
  const id = callIdOf(order);
  if (!id) return 200;
  const store = getCallStore();
  const link = linkFor(id);
  if (!store || !link) {
    console.error("A Call was paid but Send a Call is not set up; Shopify will retry", id);
    return 503;
  }
  const call = await store.byId(id);
  if (!call || call.status !== "pending") return 200;

  const sentAt = now.toISOString();
  const paidCents = Math.round(Number(order.total_price) * 100);
  const paid = { tokenHash: link.tokenHash, sentAt, expiresAt: linkExpiry(sentAt), orderId: String(order.name ?? order.admin_graphql_api_id ?? ""), paidCents: Number.isFinite(paidCents) ? paidCents : 0 };
  // Shopify may send the same webhook twice; only the first moves the Call to sent and sends the link.
  if (!(await store.markSent(id, paid))) return 200;
  const sent = await sendLink({ ...call, ...paid, status: "sent" }, claimUrl(link.token));
  if (sent.ok) await store.update(id, { deliveredAt: new Date().toISOString() });
  else console.error("A Call was paid but its link was not sent; the daily job retries", id, sent.reason);
  return 200;
}
