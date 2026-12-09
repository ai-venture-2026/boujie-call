"use server";

import { getCallStore } from "./call-store";
import { claimed } from "./call-jobs";
import { hashToken, isExpired, TOKEN_SHAPE, type Address } from "./calls";
import { getProduct, stockKey } from "./products";
import { getCatalog } from "./shopify";
import { clean } from "./text-input";
import { US_STATES } from "./us-states";

export type ClaimResult = { ok: true } | { ok: false; message: string };

const NO_GIFT = "This link doesn't match a gift.";
const fail = (message: string): ClaimResult => ({ ok: false, message });

function readAddress(raw: unknown): Address | string {
  const a = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const address = { name: clean(a.name, 80), line1: clean(a.line1, 100), line2: clean(a.line2 ?? "", 100), city: clean(a.city, 60), state: clean(a.state, 2)?.toUpperCase(), zip: clean(a.zip, 10) };
  if (!address.name) return "Enter the name to ship to.";
  if (!address.line1) return "Enter your street address.";
  if (!address.city) return "Enter your city.";
  if (address.line2 === null) return "Shorten the second address line.";
  if (!address.state || !US_STATES.includes(address.state)) return "Choose your state.";
  if (!address.zip || !/^\d{5}(-\d{4})?$/.test(address.zip)) return "Enter a 5 digit ZIP code.";
  return address as Address;
}

// sizes line up with the Call's pieces, one size each.
export async function claimCall(token: string, input: { sizes?: unknown; address?: unknown }): Promise<ClaimResult> {
  const store = getCallStore();
  if (!store || !process.env.OWNER_EMAIL) return fail("Claiming opens soon.");
  if (typeof token !== "string" || !TOKEN_SHAPE.test(token)) return fail(NO_GIFT);
  const hash = hashToken(token);
  const call = await store.byTokenHash(hash);
  if (!call || call.status === "pending") return fail(NO_GIFT);
  if (call.status === "claimed") return fail("This gift has already been claimed.");
  const now = new Date();
  if (isExpired(call, now)) return fail("This gift link has expired.");

  const raw = Array.isArray(input?.sizes) ? input.sizes : [];
  const sizes: string[] = [];
  for (const [i, p] of call.pieces.entries()) {
    const size = clean(raw[i], 4);
    const product = getProduct(p.slug);
    if (!size || !product?.sizes.includes(size)) return fail(call.pieces.length === 1 ? "Choose your size." : `Choose your size for ${product?.name ?? "each piece"}.`);
    sizes.push(size);
  }
  const address = readAddress(input?.address);
  if (typeof address === "string") return fail(address);
  const catalog = await getCatalog();
  for (const [i, p] of call.pieces.entries()) {
    const stock = catalog?.[p.slug]?.stock;
    const key = stockKey(p.colorway, sizes[i]);
    if (!stock || !(key in stock)) return fail("We couldn't check your size. Please try again.");
    if (stock[key] === 0) return fail(`${getProduct(p.slug)?.name} in ${p.colorway} is sold out in ${sizes[i]}. Choose another size.`);
  }

  const claim = { sizes, address, claimedAt: now.toISOString(), notified: false };
  if (!(await store.claim(hash, claim, now))) return fail("This gift has already been claimed.");
  await claimed({ ...call, status: "claimed", claim }, store, catalog);
  return { ok: true };
}
