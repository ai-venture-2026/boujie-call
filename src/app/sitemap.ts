import type { MetadataRoute } from "next";
import { pageUpdated, SITE_URL } from "@/lib/content";
import { getHelp, helpLinks } from "@/lib/help";
import { products } from "@/lib/products";

// Real dates from PAGE_UPDATED: a deploy that changes nothing on a page does not claim the page changed.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/shop", "/gifts", "/about", ...products.map((p) => `/shop/${p.slug}`), ...helpLinks(getHelp()).map((l) => l.href)].map((path) => ({ url: new URL(path, SITE_URL).href, lastModified: new Date(pageUpdated(path)) }));
}
