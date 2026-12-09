import { getCallStore } from "./call-store";
import { hashToken, isExpired, TOKEN_SHAPE } from "./calls";
import { getProduct, stockKey } from "./products";
import { getCatalog } from "./shopify";

export type ClaimPiece = { piece: string; slug: string; colorway: string; photo: string; sizes: string[]; soldOut: string[] };
export type OpenCall = { state: "open"; senderName: string; recipientName: string; note: string; pieces: ClaimPiece[] };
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
    pieces: call.pieces.map((p, i) => {
      const product = products[i]!;
      const colorway = product.colorways.find((c) => c.name === p.colorway);
      const stock = catalog?.[p.slug]?.stock ?? {};
      return {
        piece: product.name,
        slug: p.slug,
        colorway: p.colorway,
        photo: colorway?.gallery?.[0]?.src ?? colorway?.images[0] ?? "",
        sizes: product.sizes,
        soldOut: product.sizes.filter((s) => stock[stockKey(p.colorway, s)] === 0),
      };
    }),
  };
}
