"use server";

import type { BagLine } from "./bag";
import { tiers } from "./content";
import { forSale, getProduct, MAX_QTY, stockKey } from "./products";
import { API_VERSION, getCatalog } from "./shopify";
import { clean, hasControl } from "./text-input";

export type CheckoutResult = { ok: true; url: string; cart?: string } | { ok: false; message: string };

const SOON = "Checkout opens soon. Your bag is saved for launch.";
const RETRY = "We couldn't open checkout. Please try again.";
const GONE = "A piece in your bag is no longer available. Remove it and try again.";
const PICK_AGAIN = "A chosen piece is no longer available. Choose another.";
const MAX_LINES = 20;
const CART = `mutation ($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { id checkoutUrl } userErrors { message } } }`;

const ORDER = `query ($id: ID!) { cart(id: $id) { id } }`;
const CART_ID = /^gid:\/\/shopify\/Cart\/[^\s/]{1,300}$/;
const on = () => process.env.SHOPIFY_CHECKOUT_ENABLED === "true";

const fail = (message: string): CheckoutResult => ({ ok: false, message });

// One cart call for the bag and for gift boxes; any Shopify doubt answers RETRY.
async function createCart(lines: object[]): Promise<CheckoutResult> {
  try {
    const res = await storefront(CART, { lines });
    const result = res.ok ? (await res.json())?.data?.cartCreate : null;
    const url: unknown = result?.cart?.checkoutUrl;
    if (result?.userErrors?.length || typeof url !== "string" || !url.startsWith("https://")) return fail(RETRY);
    const id: unknown = result?.cart?.id;
    return { ok: true, url, ...(typeof id === "string" && { cart: id }) };
  } catch (error) {
    console.error("Shopify checkout unavailable", error);
    return fail(RETRY);
  }
}

const storefront = (query: string, variables: object) =>
  fetch(`https://${process.env.SHOPIFY_STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN ?? "" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

// Lines come from browser storage, so every field is checked before Shopify sees it.
const valid = (l: BagLine) => {
  const product = typeof l === "object" && l !== null ? getProduct(l.slug) : undefined;
  return !!product && forSale(product, l.colorway) && product.sizes.includes(l.size) && Number.isInteger(l.qty) && l.qty >= 1 && l.qty <= MAX_QTY;
};

// Off until SHOPIFY_CHECKOUT_ENABLED is "true" at launch; the shop keeps reading Shopify either way.
export async function startCheckout(lines: BagLine[]): Promise<CheckoutResult> {
  if (!on()) return fail(SOON);
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > MAX_LINES || !lines.every(valid)) return fail(GONE);

  const catalog = await getCatalog();
  if (!catalog) return fail(RETRY);
  const merch = [];
  for (const l of lines) {
    const key = stockKey(l.colorway, l.size);
    const live = catalog[l.slug];
    if (live?.stock[key] === 0) return fail(`${getProduct(l.slug)?.name} in ${l.colorway}, ${l.size} is sold out`);
    const id = live?.variants?.[key];
    if (!id) return fail(GONE);
    merch.push({ merchandiseId: id, quantity: l.qty });
  }

  return createCart(merch);
}

// Send a Box: the sender's choices travel as line notes on the box product, and the receiver's address
// is typed at Shopify checkout. Every field comes from the browser, so each is checked here.
export async function startBoxCheckout(input: Record<string, unknown>): Promise<CheckoutResult> {
  if (!on()) return fail("Checkout opens soon.");
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const tier = tiers.find((t) => t.name === raw.tier);
  if (!tier) return fail("Choose a box.");
  const pieces = Array.isArray(raw.pieces) ? (raw.pieces as Record<string, unknown>[]) : [];
  if (pieces.length !== tier.pieces) return fail(`Choose ${tier.pieces === 1 ? "a piece" : `${tier.pieces} pieces`}.`);
  for (const p of pieces) {
    const product = typeof p?.slug === "string" ? getProduct(p.slug) : undefined;
    if (!product || typeof p.colorway !== "string" || !forSale(product, p.colorway) || typeof p.size !== "string" || !product.sizes.includes(p.size)) return fail(PICK_AGAIN);
  }
  const one = (value: unknown, max: number) => (hasControl(value) ? null : clean(value, max));
  const senderName = one(raw.senderName, 40);
  if (!senderName) return fail("Enter your name.");
  const recipientName = one(raw.recipientName, 40);
  if (!recipientName) return fail("Enter their first name.");
  const note = clean(raw.note, 300);
  if (!note) return fail(typeof raw.note === "string" && raw.note.trim() ? "Keep the note under 300 characters." : "Write them a note.");

  const catalog = await getCatalog();
  if (!catalog) return fail(RETRY);
  const box = catalog[tier.handle]?.single;
  if (!box) return fail("This box opens soon.");
  for (const p of pieces) {
    const slug = p.slug as string;
    const key = stockKey(p.colorway as string, p.size as string);
    if (catalog[slug]?.stock[key] === 0) return fail(`${getProduct(slug)?.name} in ${p.colorway}, ${p.size} is sold out`);
    if (!catalog[slug]?.variants?.[key]) return fail(PICK_AGAIN);
  }
  const attributes = [
    ...pieces.map((p, i) => ({ key: `Piece ${i + 1}`, value: `${getProduct(p.slug as string)?.name}, ${p.colorway}, ${p.size}` })),
    { key: "To", value: recipientName },
    { key: "From", value: senderName },
    { key: "Note", value: note },
  ];
  return createCart([{ merchandiseId: box, quantity: 1, attributes }]);
}

// Shopify deletes a cart once its order is placed, so only a clean null answer counts; any doubt keeps the bag.
// No order can exist while checkout is off, so the check never reaches Shopify before launch.
export async function orderPlaced(cart: string): Promise<boolean> {
  if (!on() || typeof cart !== "string" || !CART_ID.test(cart)) return false;
  try {
    const res = await storefront(ORDER, { id: cart });
    const body = res.ok ? await res.json() : null;
    return !!body?.data && body.data.cart === null && !body.errors?.length;
  } catch {
    return false;
  }
}
