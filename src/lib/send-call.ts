"use server";

import { getCallStore } from "./call-store";
import { usPhone, type Piece } from "./calls";
import { tiers } from "./content";
import { forSale, getProduct } from "./products";
import { getCatalog } from "./shopify";
import { createCart, RETRY, type CartResult } from "./storefront";
import { clean, hasControl } from "./text-input";

export type StartResult = CartResult;

const fail = (message: string): StartResult => ({ ok: false, message });
const SOON = "Send a Call opens soon.";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Open only with SEND_A_CALL_ENABLED and checkout switched on, a database, and the link secret the payment webhook signs with.
const open = () => process.env.SEND_A_CALL_ENABLED === "true" && process.env.SHOPIFY_CHECKOUT_ENABLED === "true" && Boolean(process.env.CALL_LINK_SECRET);

// The sender picks the pieces (the receiver picks each colour and size later), pays at Shopify checkout for the
// box's "Send a Call" variant, and gives no address. The gift is saved as pending; the payment webhook sends the link.
export async function startCall(input: Record<string, unknown>): Promise<StartResult> {
  const store = getCallStore();
  if (!open() || !store) return fail(SOON);
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  const tier = tiers.find((t) => t.name === raw.tier);
  if (!tier) return fail("Choose a Call.");
  const chosen = Array.isArray(raw.pieces) ? (raw.pieces as Record<string, unknown>[]) : [];
  if (chosen.length !== tier.pieces) return fail(`Choose ${tier.pieces === 1 ? "a piece" : `${tier.pieces} pieces`}.`);
  const pieces: Piece[] = [];
  for (const p of chosen) {
    const product = typeof p?.slug === "string" ? getProduct(p.slug) : undefined;
    if (!product || !product.colorways.some((c) => forSale(product, c.name))) return fail("Choose a piece.");
    pieces.push({ slug: product.slug });
  }

  const one = (value: unknown, max: number) => (hasControl(value) ? null : clean(value, max));
  const senderName = one(raw.senderName, 40);
  if (!senderName) return fail("Enter your name.");
  const senderEmail = one(raw.senderEmail, 254);
  if (!senderEmail || !EMAIL.test(senderEmail)) return fail("Enter your email address.");
  const recipientName = one(raw.recipientName, 40);
  if (!recipientName) return fail("Enter their first name.");
  const recipientPhone = usPhone(raw.recipientPhone);
  if (!recipientPhone) return fail("Enter their US mobile number.");
  const recipientEmail = one(raw.recipientEmail, 254);
  if (!recipientEmail || !EMAIL.test(recipientEmail)) return fail("Enter their email address.");
  const note = clean(raw.note, 300);
  if (note === null) return fail(typeof raw.note === "string" ? "Keep the note under 300 characters." : "Write them a note.");
  if (!note) return fail("Write them a note.");

  const catalog = await getCatalog();
  if (!catalog) return fail(RETRY);
  for (const p of pieces) if (!catalog[p.slug]) return fail(`${getProduct(p.slug)?.name} isn't available to send yet.`);
  const variant = catalog[tier.handle]?.call;
  if (!variant) return fail(SOON);

  const id = crypto.randomUUID();
  await store.save({
    id,
    tier: tier.name,
    pieces,
    senderName,
    senderEmail,
    recipientName,
    recipientEmail,
    recipientPhone,
    note,
    tokenHash: "",
    status: "pending",
    createdAt: new Date().toISOString(),
    sentAt: "",
    expiresAt: "",
    deliveredAt: "",
    remindedAt: "",
    nudgedAt: "",
    orderId: "",
    paidCents: 0,
  });
  // "_call" starts with an underscore, so checkout hides it; the payment webhook reads it back from the order.
  const attributes = [
    { key: "_call", value: id },
    ...pieces.map((p, i) => ({ key: `Piece ${i + 1}`, value: `${getProduct(p.slug)?.name}` })),
    { key: "To", value: recipientName },
    { key: "From", value: senderName },
  ];
  return createCart([{ merchandiseId: variant, quantity: 1, attributes }]);
}
