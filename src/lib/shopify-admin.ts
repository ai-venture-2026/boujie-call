import "server-only";
import type { Address } from "./calls";
import { API_VERSION } from "./shopify";

// The Admin API is reached through a Dev Dashboard app installed on the store, with the scopes
// read_products, read_orders, write_draft_orders and write_gift_cards. Its Client ID and secret
// (SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET) are traded for a token that lasts about 24 hours. Without them
// these answer "not configured" and the owner is told to act by hand.
export type AdminResult<T> = { ok: true; value: T } | { ok: false; reason: "not configured" | "failed" };

// Renew a few minutes early so a token never runs out mid-request.
const EARLY_MS = 5 * 60 * 1000;
let cached: { token: string; expiresAt: number } | null = null;
let pending: Promise<string | null> | null = null;

export function forgetAdminToken() {
  cached = null;
  pending = null;
}

async function requestToken(domain: string, id: string, secret: string): Promise<string | null> {
  try {
    const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const body = res.ok ? await res.json() : null;
    if (!body?.access_token) {
      console.error("Shopify refused the app's Client ID and secret", res.status);
      return null;
    }
    const seconds = Number(body.expires_in) || 24 * 60 * 60;
    cached = { token: body.access_token, expiresAt: Date.now() + seconds * 1000 - EARLY_MS };
    return cached.token;
  } catch (error) {
    console.error("Shopify token endpoint unavailable", error);
    return null;
  }
}

// One request for a token at a time: callers that arrive while one is on its way share it.
function adminToken(domain: string, id: string, secret: string): Promise<string | null> {
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.token);
  pending ??= requestToken(domain, id, secret).finally(() => (pending = null));
  return pending;
}

async function admin(query: string, variables: object): Promise<Record<string, unknown> | null | "not configured"> {
  const id = process.env.SHOPIFY_CLIENT_ID;
  const secret = process.env.SHOPIFY_CLIENT_SECRET;
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  if (!id || !secret || !domain) return "not configured";
  try {
    const post = async () => {
      const token = await adminToken(domain, id, secret);
      if (!token) return null;
      return fetch(`https://${domain}/admin/api/${API_VERSION}/graphql.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
        body: JSON.stringify({ query, variables }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    };
    let res = await post();
    // A token revoked or expired early: get a fresh one and try once more.
    if (res?.status === 401) {
      cached = null;
      res = await post();
    }
    if (!res) return null;
    const body = res.ok ? await res.json() : null;
    if (!body?.data || body.errors?.length) {
      console.error("Shopify Admin API refused", res.status, JSON.stringify(body?.errors ?? null));
      return null;
    }
    return body.data;
  } catch (error) {
    console.error("Shopify Admin API unavailable", error);
    return null;
  }
}

type Errors = { userErrors?: { message: string }[] };
const refused = (result: Errors | undefined) => {
  if (!result || result.userErrors?.length) {
    console.error("Shopify Admin API user errors", JSON.stringify(result?.userErrors ?? null));
    return true;
  }
  return false;
};

const DRAFT = `mutation ($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id } userErrors { message } } }`;
const COMPLETE = `mutation ($id: ID!) { draftOrderComplete(id: $id) { draftOrder { order { id name } } userErrors { message } } }`;

// extras are the robe and slipper sizes. They are not Shopify products, so they go in the order note for packing.
export type GiftOrder = { variantIds: string[]; extras: string[]; address: Address; callId: string; paidOrder: string; from: string; to: string };

// The claimed pieces become a $0 order paid by the sender's original order, so they show in Shopify's
// list to ship, with the receiver's address, and leave stock like any other sale.
export async function createGiftOrder(gift: GiftOrder): Promise<AdminResult<{ id: string; name: string }>> {
  const words = gift.address.name.split(" ");
  const input = {
    lineItems: gift.variantIds.map((variantId) => ({ variantId, quantity: 1 })),
    shippingAddress: {
      firstName: words.length > 1 ? words.slice(0, -1).join(" ") : "",
      lastName: words.at(-1),
      address1: gift.address.line1,
      address2: gift.address.line2,
      city: gift.address.city,
      provinceCode: gift.address.state,
      zip: gift.address.zip,
      countryCode: "US",
    },
    appliedDiscount: { title: "Boujie Call, paid by the sender", valueType: "PERCENTAGE", value: 100 },
    shippingLine: { title: "Included with the Call", priceWithCurrency: { amount: "0.00", currencyCode: "USD" } },
    tags: ["Send a Call"],
    note: `Send a Call from ${gift.from} to ${gift.to}. Paid with order ${gift.paidOrder}.${gift.extras.length ? ` Also pack: ${gift.extras.join("; ")}.` : ""}`,
    customAttributes: [{ key: "Call", value: gift.callId }],
  };
  const created = await admin(DRAFT, { input });
  if (created === "not configured") return { ok: false, reason: "not configured" };
  const draft = created?.draftOrderCreate as (Errors & { draftOrder?: { id: string } }) | undefined;
  if (refused(draft) || !draft?.draftOrder) return { ok: false, reason: "failed" };
  const done = await admin(COMPLETE, { id: draft.draftOrder.id });
  const order = (done !== "not configured" && (done?.draftOrderComplete as (Errors & { draftOrder?: { order?: { id: string; name: string } } }) | undefined)) || undefined;
  if (refused(order) || !order?.draftOrder?.order) return { ok: false, reason: "failed" };
  return { ok: true, value: order.draftOrder.order };
}

const GIFT_CARD = `mutation ($input: GiftCardCreateInput!) { giftCardCreate(input: $input) { giftCard { id } userErrors { message code } } }`;

// Store credit that never expires: no expiresOn. The code is chosen by us, so when a retry after a timeout
// hears the code is taken, the card already exists and no second one is issued. Its id is then unknown ("").
export async function createGiftCard(code: string, cents: number, note: string): Promise<AdminResult<{ id: string }>> {
  const made = await admin(GIFT_CARD, { input: { code, initialValue: (cents / 100).toFixed(2), note } });
  if (made === "not configured") return { ok: false, reason: "not configured" };
  const card = made?.giftCardCreate as { giftCard?: { id: string }; userErrors?: { message: string; code?: string }[] } | undefined;
  if (card?.userErrors?.length && card.userErrors.every((e) => e.code === "TAKEN")) return { ok: true, value: { id: "" } };
  if (refused(card) || !card?.giftCard) return { ok: false, reason: "failed" };
  return { ok: true, value: { id: card.giftCard.id } };
}
