import { readFileSync } from "node:fs";
import { getCatalog, withLive } from "@/lib/shopify";
import { products } from "@/lib/products";
import { GET } from "@/app/api/prices/route";
import { GET as getStock } from "@/app/api/stock/route";

const variant = (color: string, size: string, availableForSale: boolean, quantityAvailable: number | null, amount = "48.0") => ({
  availableForSale,
  quantityAvailable,
  price: { amount },
  selectedOptions: [
    { name: "Color", value: color },
    { name: "Size", value: size },
  ],
});

const answer = (nodes: unknown[]) => ({ ok: true, status: 200, json: async () => ({ data: { products: { nodes } } }) });

const romper = {
  handle: "the-romper",
  variants: { nodes: [variant("Rose", "S", true, 2), variant("Rose", "M", false, 0), variant("Rose", "L", true, null), variant("Rose", "XL", true, 0)] },
};

describe("getCatalog", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const connect = (fetch: unknown) => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubGlobal("fetch", fetch);
  };

  it("does not call Shopify without the env vars", async () => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await getCatalog()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  describe("gift boxes", () => {
    const boxVariant = (id: string, options: { name: string; value: string }[], availableForSale = true) => ({ id, availableForSale, quantityAvailable: null, price: { amount: "150.0" }, selectedOptions: options });
    const box = (nodes: unknown[]) => connect(vi.fn().mockResolvedValue(answer([{ handle: "signature-call", variants: { nodes } }])));

    it("keeps a box's only variant for Send a Box, with no Send a Call", async () => {
      box([boxVariant("gid://v/1", [{ name: "Title", value: "Default Title" }])]);
      expect((await getCatalog())?.["signature-call"]).toMatchObject({ single: "gid://v/1", priceCents: 15000 });
      expect((await getCatalog())?.["signature-call"].call).toBeUndefined();
    });

    it("tells the Send a Call variant from the Send a Box one, in any order and case", async () => {
      box([boxVariant("gid://v/call", [{ name: "Delivery", value: " send a CALL " }]), boxVariant("gid://v/box", [{ name: "Delivery", value: "Ship to me" }])]);
      expect((await getCatalog())?.["signature-call"]).toMatchObject({ single: "gid://v/box", call: "gid://v/call" });
    });

    it("leaves out a Send a Call variant that is not for sale", async () => {
      box([boxVariant("gid://v/box", [{ name: "Delivery", value: "Ship to me" }]), boxVariant("gid://v/call", [{ name: "Delivery", value: "Send a Call" }], false)]);
      expect((await getCatalog())?.["signature-call"].call).toBeUndefined();
    });
  });

  it("returns null when the request fails", async () => {
    connect(vi.fn().mockRejectedValue(new Error("offline")));
    expect(await getCatalog()).toBeNull();
  });

  it("returns null on a non-200 answer", async () => {
    connect(vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) }));
    expect(await getCatalog()).toBeNull();
  });

  it("returns null when the answer has no data", async () => {
    connect(vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ errors: [{ message: "bad" }] }) }));
    expect(await getCatalog()).toBeNull();
  });

  it("returns null when Shopify lists no products", async () => {
    connect(vi.fn().mockResolvedValue(answer([])));
    expect(await getCatalog()).toBeNull();
  });

  it("returns null for a price that is not a finite number", async () => {
    connect(vi.fn().mockResolvedValue(answer([{ handle: "the-romper", variants: { nodes: [variant("Rose", "S", true, 1, "1e400")] } }])));
    expect((await getCatalog())?.["the-romper"].priceCents).toBeNull();
  });

  it("sends the token to the store's Storefront API", async () => {
    const fetch = vi.fn().mockResolvedValue(answer([]));
    connect(fetch);
    await getCatalog();
    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/^https:\/\/example\.myshopify\.com\/api\/[\d-]+\/graphql\.json$/);
    expect(init.headers["X-Shopify-Storefront-Access-Token"]).toBe("test-token");
  });

  it("maps each variant to its stock count", async () => {
    connect(vi.fn().mockResolvedValue(answer([romper])));
    const catalog = await getCatalog();
    expect(catalog?.["the-romper"].stock).toEqual({ "Rose/S": 2, "Rose/M": 0, "Rose/L": null, "Rose/XL": null });
  });

  it("reads the price in cents", async () => {
    connect(vi.fn().mockResolvedValue(answer([romper])));
    expect((await getCatalog())?.["the-romper"].priceCents).toBe(4800);
  });

  it("keys each variant id by its stock key", async () => {
    const withId = { handle: "the-romper", variants: { nodes: [{ ...variant("Rose", "S", true, 2), id: "gid://shopify/ProductVariant/1" }] } };
    connect(vi.fn().mockResolvedValue(answer([withId])));
    expect((await getCatalog())?.["the-romper"].variants).toEqual({ "Rose/S": "gid://shopify/ProductVariant/1" });
  });

  it("maps hand typed option values to the site spelling", async () => {
    const typed = { handle: "the-romper", variants: { nodes: [{ ...variant(" rose ", "s", true, 2), id: "gid://shopify/ProductVariant/1" }] } };
    connect(vi.fn().mockResolvedValue(answer([typed])));
    const live = (await getCatalog())?.["the-romper"];
    expect(live?.stock).toEqual({ "Rose/S": 2 });
    expect(live?.variants).toEqual({ "Rose/S": "gid://shopify/ProductVariant/1" });
  });
});

describe("GET /api/prices", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("answers each piece's Shopify price in cents", async () => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer([{ handle: "the-romper", variants: { nodes: [variant("Rose", "S", true, 2, "52.0")] } }])));
    expect(await (await GET()).json()).toEqual({ "the-romper": 5200 });
  });
});

describe("withLive", () => {
  const find = (list: typeof products, slug: string) => list.find((p) => p.slug === slug)!;

  it("leaves the products unchanged without a catalog", () => {
    expect(withLive(products, null)).toEqual(products);
  });

  it("marks a product Shopify does not sell as coming soon", () => {
    const live = withLive(products, { "the-romper": { priceCents: 4800, stock: {} } });
    expect(find(live, "the-boujie-set").comingSoon).toBe(true);
    expect(find(live, "the-romper").comingSoon).toBeFalsy();
  });

  it("takes the price from Shopify", () => {
    const live = withLive(products, { "the-romper": { priceCents: 5200, stock: {} } });
    expect(find(live, "the-romper").priceCents).toBe(5200);
  });

  it("keeps the local price when Shopify's does not parse", () => {
    const live = withLive(products, { "the-romper": { priceCents: null, stock: {} } });
    expect(find(live, "the-romper").priceCents).toBe(4800);
  });

  it("ignores variants that match no local colorway or size", () => {
    const live = withLive(products, { "the-romper": { priceCents: 4800, stock: { "Rose/S": 1, "Gold/S": 0, "Rose/XXL": 0 } } });
    expect(find(live, "the-romper").stock).toEqual({ "Rose/S": 1 });
  });
});

describe("Server boundary", () => {
  it("marks the Shopify module server only, so a client import fails the build", () => {
    expect(readFileSync("src/lib/shopify.ts", "utf8").startsWith('import "server-only";')).toBe(true);
  });

  it("pins the Node major the build runs on", () => {
    expect(JSON.parse(readFileSync("package.json", "utf8")).engines.node).toBe("24.x");
  });
});

describe("GET /api/stock", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("answers only the sold-out sizes of each piece", async () => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer([{ handle: "the-romper", variants: { nodes: [variant("Rose", "S", false, 0), variant("Rose", "M", true, 2), variant("Rose", "L", true, null)] } }])));
    expect(await (await getStock()).json()).toEqual({ "the-romper": ["Rose/S"] });
  });

  it("leaves out handles the site does not sell", async () => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer([{ handle: "secret-drop", variants: { nodes: [variant("Rose", "S", false, 0)] } }])));
    expect(await (await getStock()).json()).toEqual({});
  });
});
