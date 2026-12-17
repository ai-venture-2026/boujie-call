"use server";

import { getCallStore } from "./call-store";
import { claimed } from "./call-jobs";
import { hashToken, isExpired, TOKEN_SHAPE, type Address } from "./calls";
import { readExtras, tiers } from "./content";
import { forSale, getProduct, stockKey } from "./products";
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

// colorways and sizes line up with the Call's pieces: the receiver picks a colour and a size for each.
export async function claimCall(token: string, input: { colorways?: unknown; sizes?: unknown; extras?: unknown; address?: unknown }): Promise<ClaimResult> {
  const store = getCallStore();
  if (!store || !process.env.OWNER_EMAIL) return fail("Claiming opens soon.");
  if (typeof token !== "string" || !TOKEN_SHAPE.test(token)) return fail(NO_GIFT);
  const hash = hashToken(token);
  const call = await store.byTokenHash(hash);
  if (!call || call.status === "pending") return fail(NO_GIFT);
  if (call.status === "claimed") return fail("This gift has already been claimed.");
  const now = new Date();
  if (isExpired(call, now)) return fail("This gift link has expired.");

  const rawColours = Array.isArray(input?.colorways) ? input.colorways : [];
  const rawSizes = Array.isArray(input?.sizes) ? input.sizes : [];
  const colorways: string[] = [];
  const sizes: string[] = [];
  for (const [i, p] of call.pieces.entries()) {
    const product = getProduct(p.slug);
    const forPiece = call.pieces.length === 1 ? "" : ` for ${product?.name ?? "each piece"}`;
    const colour = clean(rawColours[i], 40);
    if (!product || !colour || !forSale(product, colour)) return fail(`Choose your colour${forPiece}.`);
    const size = clean(rawSizes[i], 4);
    if (!size || !product.sizes.includes(size)) return fail(`Choose your size${forPiece}.`);
    colorways.push(colour);
    sizes.push(size);
  }
  const extras = readExtras(tiers.find((t) => t.name === call.tier)?.extras ?? [], input?.extras);
  if ("missing" in extras) return fail(`Choose your ${extras.missing.ask}.`);
  const address = readAddress(input?.address);
  if (typeof address === "string") return fail(address);
  const catalog = await getCatalog();
  for (const [i, p] of call.pieces.entries()) {
    const stock = catalog?.[p.slug]?.stock;
    const key = stockKey(colorways[i], sizes[i]);
    if (!stock || !(key in stock)) return fail("We couldn't check your size. Please try again.");
    if (stock[key] === 0) return fail(`${getProduct(p.slug)?.name} in ${colorways[i]} is sold out in ${sizes[i]}. Choose another size or colour.`);
  }

  const claim = { colorways, sizes, extras: extras.sizes, address, claimedAt: now.toISOString(), notified: false };
  if (!(await store.claim(hash, claim, now))) return fail("This gift has already been claimed.");
  await claimed({ ...call, status: "claimed", claim }, store, catalog);
  return { ok: true };
}
