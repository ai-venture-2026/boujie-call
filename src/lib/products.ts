// THE PRODUCT DATA FILE. Fallback catalog until the Shopify Storefront API is connected.
// Every name, price, colorway and photo for the shop lives here. Prices are in cents
// (4800 = $48.00). Add photo paths to each colorway's images when photography arrives.

export type Colorway = {
  name: string;
  hex: string;
  // Optional CSS background for prints; plain colorways use hex.
  swatch?: string;
  // Photo paths in /public, in gallery order. Empty shows placeholder frames.
  images: string[];
  // Shop grid and product page photos with their alt view; Home and the bag keep images.
  gallery?: { src: string; view: string }[];
  // Announced before its photos and Shopify product exist: shown, never sold.
  comingSoon?: boolean;
};

export type Product = {
  slug: string;
  name: string;
  priceCents: number;
  placeholderPrice: boolean;
  description: string;
  fabric: string | null;
  care: string | null;
  // Any number of colorways per piece.
  colorways: Colorway[];
  sizes: string[];
  // Live from Shopify, keyed "Colorway/Size": 0 sold out, n left, null in stock with no count.
  stock?: Record<string, number | null>;
  // Shopify answered but does not sell this piece.
  comingSoon?: boolean;
};

export const MAX_QTY = 10;

export const stockKey = (colorway: string, size: string) => `${colorway}/${size}`;

const sizes = ["S", "M", "L", "XL"];

// Hex values are stand-ins until product photos exist.
const rose: Colorway = { name: "Rose", hex: "#f2a7c3", images: [] };
const afterDark: Colorway = { name: "After Dark", hex: "#141014", images: [] };
const powderBlue: Colorway = { name: "Powder Blue", hex: "#b9d3ea", images: [] };
const mocha: Colorway = { name: "Mocha", hex: "#4a2c22", images: [] };
const bloom: Colorway = {
  name: "Bloom",
  hex: "#ffffff",
  swatch: "radial-gradient(circle, #f7b8cc 1.5px, transparent 2px) 0 0 / 9px 9px, radial-gradient(circle, #bfe6d2 1.5px, transparent 2px) 4.5px 4.5px / 9px 9px, #ffffff",
  images: [],
};

export const colorwaySlug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

// Every link into a product page names the colour it shows, so the page opens on it.
export const productHref = (slug: string, colour: string) => `/shop/${slug}?colorway=${colorwaySlug(colour)}`;

// Cutouts live in public/images/products as <slug>-<colorway>.webp, studio photos in studio/<slug>-<colorway>-<view>.webp.
const photographed = (slug: string, colorways: Colorway[], studio: Record<string, string[]>): Colorway[] =>
  colorways.map((c) => {
    if (c.comingSoon) return c;
    const name = `${slug}-${colorwaySlug(c.name)}`;
    const cutout = `/images/products/${name}.webp`;
    const views = (studio[c.name] ?? []).map((view) => ({ src: `/images/products/studio/${name}-${view}.webp`, view }));
    return { ...c, images: [cutout], gallery: [...views, { src: cutout, view: "on its own" }] };
  });

const frontBack = ["front", "back"];

export const products: Product[] = [
  {
    slug: "the-slip-dress",
    name: "The Slip Dress",
    priceCents: 4800,
    placeholderPrice: false,
    description: "The one you reach for when the night is yours.",
    fabric: "76% nylon, 24% spandex",
    care: null,
    colorways: photographed("the-slip-dress", [rose, afterDark, bloom], { Rose: frontBack, "After Dark": frontBack, Bloom: frontBack }),
    sizes,
  },
  {
    slug: "the-boujie-set",
    name: "The Boujie Set",
    priceCents: 4800,
    placeholderPrice: false,
    description: "A cami and shorts set, cute enough for brunch and soft enough to sleep in.",
    fabric: "76% nylon, 24% spandex",
    care: null,
    colorways: photographed("the-boujie-set", [afterDark, powderBlue, rose], { "After Dark": frontBack, "Powder Blue": ["front", "side"], Rose: frontBack }),
    sizes,
  },
  {
    slug: "the-romper",
    name: "The Romper",
    priceCents: 4800,
    placeholderPrice: false,
    description: "One piece, zero effort. Soft, flirty, and made to be lived in.",
    fabric: "76% nylon, 24% spandex",
    care: null,
    colorways: photographed("the-romper", [powderBlue, mocha, afterDark, rose], { "Powder Blue": frontBack, Mocha: frontBack, "After Dark": frontBack, Rose: frontBack }),
    sizes,
  },
];

// A colour counts as sold out only when every size is known to be at 0; unknown counts stay buyable.
export function availability(product: Product, colour: string): "Coming soon" | "Sold out" | null {
  if (product.comingSoon || product.colorways.find((c) => c.name === colour)?.comingSoon) return "Coming soon";
  return product.sizes.length > 0 && product.sizes.every((s) => product.stock?.[stockKey(colour, s)] === 0) ? "Sold out" : null;
}

// A colour that exists and is not merely announced; every path that sells or gifts checks this.
export const forSale = (product: Product, colour: unknown) => product.colorways.some((c) => c.name === colour && !c.comingSoon);

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

// Facts the owner has not confirmed stay null and their lines stay hidden; her answers go here (Alex, 2026-11-13).
export const getOffer = (): string | null => null;

// Garment measurements in cm, laid flat, from the owner's size charts (Alex, 2026-12-02). Her charts list bust, waist
// and hem as half widths, doubled here; lengths and leg opening are listed whole.
const garment: Record<string, { title: string | null; columns: string[]; cm: Record<string, number[]> }[]> = {
  "the-slip-dress": [
    {
      title: null,
      columns: ["Bust", "Waist", "Hem", "Front length", "Back length"],
      cm: { S: [70, 57.6, 83, 58.5, 53.5], M: [74, 61.6, 87, 60.3, 55.2], L: [78, 65.6, 91, 62.1, 56.9], XL: [82, 69.6, 95, 63.9, 58.6] },
    },
  ],
  "the-romper": [
    {
      title: null,
      columns: ["Bust", "Waist", "Front length", "Leg opening"],
      cm: { S: [57, 47.4, 37, 43.5], M: [61, 51.4, 38.3, 45.06], L: [65, 55.4, 39.6, 46.62], XL: [69, 59.4, 40.9, 48.18] },
    },
  ],
  "the-boujie-set": [
    { title: "Top", columns: ["Bust", "Waist", "Hem", "Front length"], cm: { S: [66, 56, 64, 20.2], M: [70, 60, 68, 20.7], L: [74, 64, 72, 21.2], XL: [78, 68, 76, 21.7] } },
    { title: "Shorts", columns: ["Waist", "Front length", "Back length"], cm: { S: [45.6, 15.7, 21.8], M: [49.4, 16.7, 22.8], L: [53.2, 17.7, 23.8], XL: [57, 18.7, 24.8] } },
  ],
};

const inchesAndCm = (cm: number) => `${(cm / 2.54).toFixed(1)} / ${Number(cm.toFixed(1))}`;

export type SizeTable = { title: string | null; columns: string[]; chart: Record<string, string[]> };

export const getSizeTables = (slug: string): SizeTable[] | null =>
  garment[slug]?.map(({ title, columns, cm }) => ({ title, columns, chart: Object.fromEntries(Object.entries(cm).map(([size, row]) => [size, row.map(inchesAndCm)])) })) ?? null;
