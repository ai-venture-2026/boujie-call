import "server-only";
import { API_VERSION } from "./shopify";

// Shared by checkout.ts and send-call.ts. Kept out of those "use server" files so the browser can never call it directly.
export const RETRY = "We couldn't open checkout. Please try again.";
export type CartResult = { ok: true; url: string; cart?: string } | { ok: false; message: string };

const CART = `mutation ($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { id checkoutUrl } userErrors { message } } }`;

export const storefront = (query: string, variables: object) =>
  fetch(`https://${process.env.SHOPIFY_STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN ?? "" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

// One cart call for the bag, gift boxes and Calls; any Shopify doubt answers RETRY.
export async function createCart(lines: object[]): Promise<CartResult> {
  try {
    const res = await storefront(CART, { lines });
    const result = res.ok ? (await res.json())?.data?.cartCreate : null;
    const url: unknown = result?.cart?.checkoutUrl;
    if (result?.userErrors?.length || typeof url !== "string" || !url.startsWith("https://")) return { ok: false, message: RETRY };
    const id: unknown = result?.cart?.id;
    return { ok: true, url, ...(typeof id === "string" && { cart: id }) };
  } catch (error) {
    console.error("Shopify checkout unavailable", error);
    return { ok: false, message: RETRY };
  }
}
