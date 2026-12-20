import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import NotFound, { metadata as notFoundMetadata } from "@/app/not-found";
import robots from "@/app/robots";
import ErrorPage from "@/app/error";
import { indexing } from "@/lib/content";
import sitemap from "@/app/sitemap";
import { metadata } from "@/app/layout";
import { metadata as home } from "@/app/page";
import { metadata as shop } from "@/app/shop/page";
import { generateMetadata as productMetadata } from "@/app/shop/[slug]/page";
import { metadata as about } from "@/app/about/page";
import { metadata as sendACall } from "@/app/gifts/page";
import { metadata as help } from "@/app/help/page";
import { metadata as privacy } from "@/app/privacy/page";
import { metadata as terms } from "@/app/terms/page";
import { metadata as shipping } from "@/app/shipping/page";
import { metadata as refunds } from "@/app/refunds/page";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout from "@/app/layout";
import type { Metadata } from "next";
import { products } from "@/lib/products";
import { getHelp } from "@/lib/help";

vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i data-testid="vercel-analytics" /> }));
vi.mock("next/font/google", () => ({ Cormorant_Garamond: () => ({ variable: "" }), DM_Sans: () => ({ variable: "" }) }));

describe("404 page", () => {
  it("says the page didn't pick up", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page didn't pick up.");
  });

  it("links back home", () => {
    render(<NotFound />);
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });
});

describe("sitemap", () => {
  it("lists only the pages that exist", () => {
    expect(sitemap().map((e) => e.url)).toEqual([
      "https://boujiecall.com/",
      "https://boujiecall.com/shop",
      "https://boujiecall.com/gifts",
      "https://boujiecall.com/about",
      "https://boujiecall.com/shop/the-slip-dress",
      "https://boujiecall.com/shop/the-boujie-set",
      "https://boujiecall.com/shop/the-romper",
      "https://boujiecall.com/help",
      "https://boujiecall.com/privacy",
      "https://boujiecall.com/terms",
      "https://boujiecall.com/shipping",
      "https://boujiecall.com/refunds",
    ]);
  });
});

describe("sitemap dates", () => {
  it("gives each page its own real date, not the build time", () => {
    const entries = sitemap();
    const dates = new Set(entries.map((e) => String(e.lastModified)));
    expect(dates.size).toBeGreaterThan(1);
    entries.forEach((e) => expect(Number.isNaN(new Date(e.lastModified as Date).getTime())).toBe(false));
    expect(new Date(entries.find((e) => e.url.endsWith("/refunds"))!.lastModified as Date).toISOString().slice(0, 10)).toBe("2026-12-17");
  });
});

describe("robots", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("points crawlers to the sitemap", () => {
    expect(robots().sitemap).toBe("https://boujiecall.com/sitemap.xml");
  });

  it("opens the live site to search engines", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect(robots().rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/bag", "/api/", "/call/"] });
  });

  it("closes previews to search engines", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("marks pages noindex off the live site", () => {
    expect(indexing({ VERCEL_ENV: "preview" })).toEqual({ index: false, follow: false });
  });

  it("leaves indexing alone on the live site", () => {
    expect(indexing({ VERCEL_ENV: "production" })).toBeUndefined();
  });
});

describe("error page", () => {
  it("offers to try again", () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("x")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalled();
  });

  it("links back to the shop", () => {
    render(<ErrorPage error={new Error("x")} reset={() => {}} />);
    expect(screen.getByRole("link", { name: "Back to the shop" })).toHaveAttribute("href", "/shop");
  });
});

describe("share metadata", () => {
  it("resolves URLs against boujiecall.com", () => {
    expect(String(metadata.metadataBase)).toBe("https://boujiecall.com/");
  });

  it("ships a 1200 by 630 share image", () => {
    const png = readFileSync("src/app/opengraph-image.png");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it("describes the share image for screen readers", () => {
    expect(readFileSync("src/app/opengraph-image.alt.txt", "utf8")).toMatch(/gift box/);
  });
});

describe("404 button", () => {
  it("uses the slim pill", () => {
    const { container } = render(<NotFound />);
    expect(container.querySelector(".btn")).toBeNull();
  });
});

describe("canonical links", () => {
  const product = (slug: string) => productMetadata({ params: Promise.resolve({ slug }) });
  const byPath: Record<string, () => Metadata | Promise<Metadata>> = {
    "/": () => home,
    "/shop": () => shop,
    "/shop/the-slip-dress": () => product("the-slip-dress"),
    "/shop/the-boujie-set": () => product("the-boujie-set"),
    "/shop/the-romper": () => product("the-romper"),
    "/about": () => about,
    "/gifts": () => sendACall,
    "/help": () => help,
    "/privacy": () => privacy,
    "/terms": () => terms,
    "/shipping": () => shipping,
    "/refunds": () => refunds,
  };
  const paths = sitemap().map((e) => new URL(e.url).pathname);

  it("covers every page in the sitemap", () => {
    expect(Object.keys(byPath).sort()).toEqual([...paths].sort());
  });

  it.each(paths)("points %s at its own address", async (path) => {
    expect((await byPath[path]()).alternates?.canonical).toBe(path);
  });

  it("resolves a canonical against the site address", () => {
    expect(new URL(about.alternates!.canonical as string, metadata.metadataBase!).href).toBe("https://boujiecall.com/about");
  });

  it("gives an unknown product no canonical", async () => {
    expect((await product("no-such-piece")).alternates).toBeUndefined();
  });
});

describe("404 title", () => {
  it("names the missing page in the browser tab", () => {
    expect(notFoundMetadata.title).toBe("Page not found | Boujie Call");
  });
});

describe("search snippets", () => {
  const long = (d: unknown) => typeof d === "string" && d.length >= 140 && d.length <= 160;

  it("fills the description of the pages and every product", async () => {
    const pages = [metadata, shop, about, sendACall, help].map((m) => m.description);
    const items = await Promise.all(products.map(async (p) => (await productMetadata({ params: Promise.resolve({ slug: p.slug }) })).description));
    expect([...pages, ...items].filter((d) => !long(d))).toEqual([]);
  });

  it("names what the shop sells in the page titles", () => {
    expect([shop, sendACall, about].map((m) => m.title)).toEqual(["Shop Luxury Nightwear | Boujie Call", "Luxury Nightwear Gift Boxes | Boujie Call", "About Boujie Call | Luxury Nightwear Gifts"]);
  });

  it("answers the shipping, cancelling and fabric questions on the Help page", () => {
    const asked = getHelp().topics.filter((t) => t.a).map((t) => t.q);
    expect(asked).toEqual(expect.arrayContaining(["Is shipping free?", "Do you ship outside the United States?", "Can I cancel or change my order?", "What are the pieces made of?"]));
  });
});

describe("visitor analytics", () => {
  it("loads Vercel Web Analytics on every page through the root layout", () => {
    expect(renderToStaticMarkup(RootLayout({ children: <main>page</main> }))).toContain('data-testid="vercel-analytics"');
  });
});
