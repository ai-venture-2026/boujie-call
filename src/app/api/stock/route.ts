import { getCatalog } from "@/lib/shopify";

export const revalidate = 60;

// Only which sizes are out, never how many are left.
export async function GET() {
  const catalog = await getCatalog();
  const soldOut = Object.fromEntries(Object.entries(catalog ?? {}).map(([slug, p]) => [slug, Object.keys(p.stock).filter((key) => p.stock[key] === 0)]));
  return Response.json(soldOut);
}
