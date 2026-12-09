import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/content";
import { getHelp, helpLinks } from "@/lib/help";
import { products } from "@/lib/products";

// Each deploy refreshes the dates, so crawlers know to look again after a change.
const BUILT = new Date();

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/shop", "/gifts", "/about", ...products.map((p) => `/shop/${p.slug}`), ...helpLinks(getHelp()).map((l) => l.href)].map((path) => ({ url: new URL(path, SITE_URL).href, lastModified: BUILT }));
}
