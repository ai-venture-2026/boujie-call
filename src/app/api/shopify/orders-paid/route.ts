import { callPaid } from "@/lib/call-paid";

// Shopify's "Order payment" webhook (orders/paid). The signature is checked against the raw body.
export async function POST(request: Request) {
  const status = await callPaid(await request.text(), request.headers.get("x-shopify-hmac-sha256"));
  return new Response(null, { status });
}
