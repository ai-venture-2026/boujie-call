import { getCallStore } from "./call-store";
import { hashToken, isExpired, TOKEN_SHAPE } from "./calls";
import { tiers, type Extra } from "./content";
import { getProduct, stockKey } from "./products";
import { getCatalog } from "./shopify";

// Each colour the receiver can choose, with its swatch, its photo and the sizes sold out in it.
export type ClaimColour = { name: string; swatch: string; photo: string; soldOut: string[] };
export type ClaimPiece = { piece: string; slug: string; sizes: string[]; colours: ClaimColour[] };
export type OpenCall = { state: "open"; senderName: string; recipientName: string; note: string; pieces: ClaimPiece[]; extras: Extra[] };
export type CallView = { state: "closed" | "missing" | "claimed" | "expired" } | OpenCall;

// Only what the claim page shows leaves the server: never the receiver's email or phone, the tier or the price paid.
export async function callView(token: string): Promise<CallView> {
  if (!getCallStore() || !process.env.OWNER_EMAIL) return { state: "closed" };
  if (!TOKEN_SHAPE.test(token)) return { state: "missing" };
  const call = await getCallStore()!.byTokenHash(hashToken(token));
  const products = call?.pieces.map((p) => getProduct(p.slug)) ?? [];
  if (!call || !products.length || products.some((p) => !p) || call.status === "pending") return { state: "missing" };
  if (call.status === "claimed") return { state: "claimed" };
  if (isExpired(call)) return { state: "expired" };
  const catalog = await getCatalog();
  return {
    state: "open",
    senderName: call.senderName,
    recipientName: call.recipientName,
    note: call.note,
    extras: tiers.find((t) => t.name === call.tier)?.extras ?? [],
    pieces: call.pieces.map((p, i) => {
      const product = products[i]!;
      const stock = catalog?.[p.slug]?.stock ?? {};
      return {
        piece: product.name,
        slug: p.slug,
        sizes: product.sizes,
        colours: product.colorways
          .filter((c) => !c.comingSoon)
          .map((c) => ({
            name: c.name,
            swatch: c.swatch ?? c.hex,
            photo: c.gallery?.[0]?.src ?? c.images[0] ?? "",
            soldOut: product.sizes.filter((s) => stock[stockKey(c.name, s)] === 0),
          })),
      };
    }),
  };
}
