import { render } from "@testing-library/react";
import { GET } from "@/app/llms.txt/route";
import sitemap from "@/app/sitemap";
import config from "../../next.config";
import About from "@/app/about/page";
import { generateMetadata } from "@/app/shop/[slug]/page";
import { metadata as rootMetadata } from "@/app/layout";
import { metadata as gifts } from "@/app/gifts/page";
import { metadata as shop } from "@/app/shop/page";
import { metadata as privacy } from "@/app/privacy/page";
import { metadata as terms } from "@/app/terms/page";
import { metadata as shipping } from "@/app/shipping/page";
import { metadata as refunds } from "@/app/refunds/page";
import { metadata as bag } from "@/app/bag/page";
import { products } from "@/lib/products";

vi.mock("next/font/google", () => ({ Cormorant_Garamond: () => ({ variable: "" }), DM_Sans: () => ({ variable: "" }) }));

describe("llms.txt", () => {
  it("summarises the pieces, gift boxes and policies from the site's own data", async () => {
    const text = await GET().text();
    expect(text).toMatch(/^# Boujie Call/);
    expect(text).toContain("The Slip Dress");
    expect(text).toContain("The Mini Call: $75.00");
    expect(text).toContain("/refunds");
    expect(text).toContain("Boujiecallsupport@gmail.com");
    expect(text).toMatch(/United States/);
  });

  it("drops coming soon from Send a Call once it opens", async () => {
    expect(await GET().text()).toContain("(Send a Call, coming soon)");
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true");
    const open = await GET().text();
    vi.unstubAllEnvs();
    expect(open).toContain("from a private link (Send a Call).");
  });
});

describe("sitemap dates", () => {
  it("dates every entry", () => {
    expect(sitemap().every((e) => e.lastModified instanceof Date)).toBe(true);
  });
});

describe("security headers", () => {
  it("sends the basic protections on every page", async () => {
    const [rule] = (await config.headers!())!;
    expect(rule.source).toBe("/(.*)");
    expect(Object.fromEntries(rule.headers.map((h) => [h.key, h.value]))).toMatchObject({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
  });
});

describe("About says where we ship", () => {
  it("says the United States, not anywhere", () => {
    const { container } = render(<About />);
    expect(container.textContent).toContain("anyone, anywhere in the United States, anytime.");
  });
});

describe("descriptions search and AI tools can quote", () => {
  it.each(products.map((p) => p.slug))("keeps the facts of %s inside what Google shows", async (slug) => {
    const { description } = await generateMetadata({ params: Promise.resolve({ slug }) });
    expect(description!.length).toBeLessThanOrEqual(160);
    for (const fact of ["$48.00", "76% nylon, 24% spandex", "S to XL", "Rose", "Ships in the US."]) expect(description).toContain(fact);
  });

  it("gives each policy and the bag its own description", () => {
    const all = [rootMetadata, privacy, terms, shipping, refunds, bag].map((m) => m.description);
    expect(new Set(all).size).toBe(6);
    for (const d of all) expect(d!.length).toBeLessThanOrEqual(160);
  });

  it("states facts, at a length search results show", async () => {
    const product = await generateMetadata({ params: Promise.resolve({ slug: "the-slip-dress" }) });
    for (const d of [rootMetadata.description, gifts.description, shop.description, product.description]) {
      expect(d!.length).toBeGreaterThanOrEqual(110);
      expect(d!.length).toBeLessThanOrEqual(170);
    }
    expect(product.description).toContain("$48.00");
    expect(product.description).toContain("76% nylon, 24% spandex");
  });

  it("shares a product link with the product's own photo", async () => {
    const product = await generateMetadata({ params: Promise.resolve({ slug: "the-slip-dress" }) });
    const images = product.openGraph?.images as { url: string; alt: string }[];
    expect(images[0].url).toContain("/images/products/the-slip-dress-");
    expect(images[0].alt).toMatch(/^The Slip Dress in /);
    expect(product.openGraph?.url).toBe("/shop/the-slip-dress");
  });
});
