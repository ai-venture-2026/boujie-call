// Something in a box, besides its pieces, that comes in sizes. ask completes "Choose a ..." and "Choose your ...".
export type Extra = { name: string; ask: string; sizes: string[] };
export type Tier = { name: string; priceCents: number | null; contents: string; handle: string; pieces: number; extras: Extra[]; photo: string; alt: string };
export type Social = { label: string; handle: string; url: string };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPrice(cents: number | null): string {
  if (cents === null) return "Price to come";
  if (cents < 0) throw new RangeError(`price cannot be negative: ${cents}`);
  return usd.format(cents / 100);
}

// 10 Days of Christmas, Dec 10 to 19, 2026. Cutoffs are noon Eastern from the owner's shipping policy, five hours behind UTC in December.
const holiday = [
  {
    until: Date.UTC(2026, 11, 14, 17),
    line: "10 Days of Christmas, Dec 10 to 19. Order by Dec 14 for Christmas delivery, or by Dec 18 with expedited shipping.",
    short: "Order by Dec 14 for Christmas delivery, or Dec 18 with expedited shipping.",
  },
  {
    until: Date.UTC(2026, 11, 18, 17),
    line: "Still time for Christmas: choose expedited shipping by noon ET, Dec 18.",
    short: "Still time for Christmas: expedited shipping by noon ET, Dec 18.",
  },
  {
    until: Date.UTC(2026, 11, 20, 5),
    line: "10 Days of Christmas ends Dec 19. Christmas delivery has closed.",
    short: "Christmas delivery has closed. 10 Days of Christmas ends Dec 19.",
  },
];

export const holidayLines = (now: Date) => holiday.find((h) => now.getTime() < h.until) ?? null;

export const holidayLine = (now: Date): string | null => holidayLines(now)?.line ?? null;

// Home: one gift, two ways to send it (Alex, 2026-12-09). Neither way names a channel until texts are approved.
export const steps = [
  {
    title: "Choose the box",
    body: "Pick a gift box and write them a personal note.",
  },
  {
    title: "Choose who chooses",
    body: "Send a Box and you pick their pieces, sizes and colors. Send a Call and they pick their own from a private link.",
  },
  {
    title: "We ship to them",
    body: "In our blush box with black satin ribbon, straight to their door.",
  },
];

// The owner's sizes, 2026-12-16. Shopify has no stock for these, so no size shows as sold out.
const robe: Extra = { name: "Robe", ask: "robe size", sizes: ["XS", "S/M", "L/XL"] };
const slippers: Extra = { name: "Slippers", ask: "slipper size", sizes: ["S (6 to 7.5)", "M (7 to 9)", "L (9 to 11)"] };

// The chosen size for each of a box's extras, by name, or the first extra still missing a real size.
export function readExtras(extras: Extra[], raw: unknown): { sizes: Record<string, string> } | { missing: Extra } {
  const given = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const missing = extras.find((e) => !e.sizes.includes(given[e.name] as string));
  return missing ? { missing } : { sizes: Object.fromEntries(extras.map((e) => [e.name, given[e.name] as string])) };
}

// The owner's gift boxes, 2026-12-02. Names stay as saved Calls reference them; handle is the box product in Shopify.
export const tiers: Tier[] = [
  {
    name: "The Mini Call", handle: "mini-call", pieces: 1, extras: [], priceCents: 7500, contents: "One piece, a satin eye mask and a scrunchie.",
    photo: "/images/send-a-call/mini-call-pink.webp", alt: "An open blush box holding a folded rose piece, a satin eye mask, a scrunchie and a note",
  },
  {
    name: "The Signature Call", handle: "signature-call", pieces: 2, extras: [slippers], priceCents: 15000, contents: "Two pieces, an eye mask, a scrunchie and slippers.",
    photo: "/images/send-a-call/signature-call-pink.webp", alt: "An open blush box holding a rose piece and a black piece, slippers, an eye mask, a scrunchie and a note",
  },
  {
    name: "The Boujie Experience", handle: "boujie-experience", pieces: 3, extras: [robe, slippers], priceCents: 25000, contents: "Three pieces, a satin robe, slippers, an eye mask, a scrunchie and a candle.",
    photo: "/images/send-a-call/boujie-experience-pink.webp", alt: "An open blush box holding rose, blue and black pieces, a satin robe, slippers, an eye mask, a scrunchie, a candle and a note",
  },
];

// Placeholder handles: confirm both with the owner before launch.
export const socials: Social[] = [
  { label: "TikTok", handle: "@boujiecall", url: "https://www.tiktok.com/@boujiecall" },
  { label: "Instagram", handle: "@boujiecall", url: "https://www.instagram.com/boujiecall" },
];

export const pages = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/gifts", label: "Gifts" },
  { href: "/about", label: "About" },
];

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL to the project's production host, so share images and the sitemap follow the deployed address.
export function siteUrl(env: Record<string, string | undefined>): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "https://boujiecall.com";
}

export const SITE_URL = siteUrl(process.env);

// Send a Call takes gifts only once SEND_A_CALL_ENABLED is true (mapped for the browser in next.config.ts).
export const callsOpen = () => process.env.NEXT_PUBLIC_CALLS_OPEN === "true";

// Only production is open to search engines, so staging and previews are never indexed as copies.
export const isLive = (env: Record<string, string | undefined>) => env.VERCEL_ENV === "production";
export const indexing = (env: Record<string, string | undefined>) => (isLive(env) ? undefined : { index: false, follow: false });

// Home hero photos. "text" is the type colour that reads on the photo's empty left side.
export type HeroSlide = { src: string; alt: string; slug: string; piece: string; colorway: string; focus: string; text: "ink" | "cream" };

export const heroSlides: HeroSlide[] = [
  { src: "/images/hero/black-slip-studio.webp", alt: "A woman laughs, turning away, in The Slip Dress in After Dark", slug: "the-slip-dress", piece: "The Slip Dress", colorway: "After Dark", focus: "48% 40%", text: "ink" },
  { src: "/images/hero/blue-romper-studio.webp", alt: "A woman sits on the floor in The Romper in Powder Blue", slug: "the-romper", piece: "The Romper", colorway: "Powder Blue", focus: "40% 60%", text: "ink" },
  { src: "/images/hero/pink-slip-studio.webp", alt: "A woman stands with a hand on her hip in The Slip Dress in Rose", slug: "the-slip-dress", piece: "The Slip Dress", colorway: "Rose", focus: "50% 30%", text: "ink" },
  { src: "/images/hero/brown-romper-studio.webp", alt: "A woman sits with one knee raised in The Romper in Mocha", slug: "the-romper", piece: "The Romper", colorway: "Mocha", focus: "52% 40%", text: "ink" },
];

// Send a Call page: the two ways to send, side by side, so a Box is never mistaken for a Call (Alex, 2026-12-09).
export const giftWays = [
  {
    way: "box",
    name: "Send a Box",
    line: "You choose everything.",
    steps: [
      { title: "Choose the box", body: "Pick the box and the pieces inside." },
      { title: "Choose for them", body: "Their sizes and colors, and your note." },
      { title: "Add their address", body: "You type it at checkout." },
      { title: "We ship to them", body: "Straight to their door." },
    ],
  },
  {
    way: "call",
    name: "Send a Call",
    line: "They choose their color and size.",
    steps: [
      { title: "Choose the box", body: "Pick the box and the pieces inside, and write your note." },
      { title: "They get a private link", body: "No size or address needed from you." },
      { title: "They choose", body: "Their own color, size and address." },
      { title: "We ship to them", body: "They have 90 days to claim. If they don't, the full amount comes back to you as store credit that never expires." },
    ],
  },
] as const;

// Main gift buttons stay neutral while Calls are closed, because they open on Send a Box.
export const giftLabel = () => (callsOpen() ? "Send a Call" : "Send a gift");

export const boxContents = [
  { name: "The pieces", note: "One in the Mini Call, two in the Signature Call, three in the Boujie Experience." },
  { name: "Eye mask", note: "In every box." },
  { name: "Scrunchie", note: "In every box." },
  { name: "Slippers", note: "In the Signature Call and the Boujie Experience." },
  { name: "Satin robe", note: "In the Boujie Experience." },
  { name: "Candle", note: "In the Boujie Experience." },
  { name: "Blush box", note: "Every Call arrives in our blush box with black satin ribbon and your personal note." },
];

// When each page's content last really changed. The sitemap and the "Last updated" lines read these, so they never
// claim a refresh that did not happen. Change a date only when its page changes. Product pages share one date.
export const PAGE_UPDATED: Record<string, string> = {
  "/": "2026-12-21",
  "/shop": "2026-12-20",
  "/shop/*": "2026-12-20",
  "/gifts": "2026-12-20",
  "/about": "2026-12-20",
  "/help": "2026-12-20",
  "/privacy": "2026-12-17",
  "/terms": "2026-12-17",
  "/shipping": "2026-12-17",
  "/refunds": "2026-12-17",
};
export const pageUpdated = (path: string): string => PAGE_UPDATED[path] ?? PAGE_UPDATED[path.startsWith("/shop/") ? "/shop/*" : ""] ?? "";
export const updatedLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
