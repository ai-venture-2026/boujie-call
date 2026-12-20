// /llms.txt: a plain summary that AI tools read to understand the site (SEO audit, 2026-12-09).
// Built from the same data as the pages, so prices and policies never drift from what shoppers see.
import { callsOpen, formatPrice, SITE_URL, socials, tiers } from "@/lib/content";
import { getHelp, helpLinks } from "@/lib/help";
import { products } from "@/lib/products";

export const revalidate = 3600;

export function GET() {
  const url = (path: string) => new URL(path, SITE_URL).href;
  const help = getHelp();
  const lines = [
    "# Boujie Call",
    "",
    `> Luxury nightwear and gift boxes for women, shipped within the United States. Send a gift box with a personal note: choose their pieces, sizes and colors yourself (Send a Box), or choose their pieces and let them choose their own color, size and address from a private link (Send a Call${callsOpen() ? "" : ", coming soon"}).`,
    "",
    "## Pieces",
    ...products.map((p) => `- [${p.name}](${url(`/shop/${p.slug}`)}): ${formatPrice(p.priceCents)}. ${p.description}${p.fabric ? ` ${p.fabric}.` : ""} Sizes ${p.sizes.join(", ")}.`),
    "",
    "## Gift boxes",
    `- [Gifts](${url("/gifts")}): every box arrives in our blush box with black satin ribbon and your personal note. Standard shipping is included.`,
    ...tiers.map((t) => `- ${t.name}: ${formatPrice(t.priceCents)}. ${t.contents}`),
    "",
    "## Help and policies",
    `- [Help](${url("/help")}): answers to common questions, listed below.`,
    ...helpLinks(help).filter((l) => l.href !== "/help").map((l) => `- [${l.label}](${url(l.href)})`),
    ...(help.contactEmail ? [`- Support: ${help.contactEmail}`] : []),
    "",
    "## Questions and answers",
    ...help.topics.filter((t) => t.a).flatMap((t) => [`### ${t.q}`, t.a, ""]),
    "## Elsewhere",
    ...socials.map((s) => `- [${s.label} ${s.handle}](${s.url})`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
