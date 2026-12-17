import { products } from "@/lib/products";
import { orderPlaced, startBoxCheckout, startCheckout } from "@/lib/checkout";


const node = (color: string, size: string, availableForSale = true) => ({
  id: `gid://shopify/ProductVariant/${color}-${size}`,
  availableForSale,
  quantityAvailable: availableForSale ? 3 : 0,
  price: { amount: "48.0" },
  selectedOptions: [
    { name: "Color", value: color },
    { name: "Size", value: size },
  ],
});

const catalog = { ok: true, status: 200, json: async () => ({ data: { products: { nodes: [{ handle: "the-romper", variants: { nodes: [node("Rose", "S"), node("Rose", "M", false)] } }] } } }) };
const cart = (body: object) => ({ ok: true, status: 200, json: async () => ({ data: { cartCreate: body } }) });
const CART_ID = "gid://shopify/Cart/c1-abc?key=k1";
const created = cart({ cart: { id: CART_ID, checkoutUrl: "https://shop.example/checkouts/abc" }, userErrors: [] });

const shopify = (cartAnswer: unknown = created) => vi.fn(async (_url: string, init: { body: string }) => (init.body.includes("cartCreate") ? cartAnswer : catalog));
const cartCalls = (fetch: ReturnType<typeof shopify>) => fetch.mock.calls.filter(([, init]) => init.body.includes("cartCreate"));

const rose = { slug: "the-romper", colorway: "Rose", size: "S", qty: 2 };

describe("startCheckout", () => {
  beforeEach(() => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const on = (fetch: unknown) => {
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "true");
    vi.stubGlobal("fetch", fetch);
  };

  it("says checkout opens soon while the switch is off", async () => {
    const fetch = shopify();
    vi.stubGlobal("fetch", fetch);
    expect(await startCheckout([rose])).toEqual({ ok: false, message: "Checkout opens soon. Your bag is saved for launch." });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns the Shopify checkout address", async () => {
    on(shopify());
    expect(await startCheckout([rose])).toEqual({ ok: true, url: "https://shop.example/checkouts/abc", cart: CART_ID });
  });

  it("sends each variant id with its quantity", async () => {
    const fetch = shopify();
    on(fetch);
    await startCheckout([rose]);
    expect(JSON.parse(cartCalls(fetch)[0][1].body).variables.lines).toEqual([{ merchandiseId: "gid://shopify/ProductVariant/Rose-S", quantity: 2 }]);
  });

  it.each([
    ["an unknown piece", { ...rose, slug: "the-robe" }],
    ["an unknown colorway", { ...rose, colorway: "Lilac" }],
    ["an unknown size", { ...rose, size: "XXL" }],
    ["a quantity of 0", { ...rose, qty: 0 }],
    ["a fractional quantity", { ...rose, qty: 1.5 }],
    ["a quantity above the maximum", { ...rose, qty: 11 }],
  ])("refuses %s without asking Shopify", async (_, line) => {
    const fetch = shopify();
    on(fetch);
    expect((await startCheckout([line])).ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("names a sold out size", async () => {
    on(shopify());
    expect(await startCheckout([{ ...rose, size: "M" }])).toEqual({ ok: false, message: "The Romper in Rose, M is sold out" });
  });

  it("skips the Shopify basket for a sold out size", async () => {
    const fetch = shopify();
    on(fetch);
    await startCheckout([{ ...rose, size: "M" }]);
    expect(cartCalls(fetch)).toEqual([]);
  });

  it("asks to try again when Shopify reports a problem", async () => {
    on(shopify(cart({ cart: null, userErrors: [{ message: "Merchandise does not exist" }] })));
    expect(await startCheckout([rose])).toEqual({ ok: false, message: "We couldn't open checkout. Please try again." });
  });

  it("asks to try again when Shopify is unreachable", async () => {
    on(vi.fn().mockRejectedValue(new Error("offline")));
    expect(await startCheckout([rose])).toEqual({ ok: false, message: "We couldn't open checkout. Please try again." });
  });
});

describe("orderPlaced", () => {
  beforeEach(() => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "true");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const answer = (data: object) => vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => data });

  it("reports an order once Shopify has removed the cart", async () => {
    vi.stubGlobal("fetch", answer({ data: { cart: null } }));
    expect(await orderPlaced(CART_ID)).toBe(true);
  });

  it("reports no order while the cart still exists", async () => {
    vi.stubGlobal("fetch", answer({ data: { cart: { id: CART_ID } } }));
    expect(await orderPlaced(CART_ID)).toBe(false);
  });

  it("reports no order when Shopify answers with errors", async () => {
    vi.stubGlobal("fetch", answer({ data: { cart: null }, errors: [{ message: "Throttled" }] }));
    expect(await orderPlaced(CART_ID)).toBe(false);
  });

  it("reports no order when Shopify is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await orderPlaced(CART_ID)).toBe(false);
  });

  it("stays off without asking Shopify while checkout is switched off", async () => {
    const fetch = answer({ data: { cart: null } });
    vi.stubGlobal("fetch", fetch);
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "false");
    expect(await orderPlaced(CART_ID)).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses an id that is not a Shopify cart without asking Shopify", async () => {
    const fetch = answer({ data: { cart: null } });
    vi.stubGlobal("fetch", fetch);
    expect(await orderPlaced("gid://shopify/Order/1")).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("Coming soon colours at checkout", () => {
  const red = { name: "Red", hex: "#9f1d35", images: [], comingSoon: true };
  const theSet = products.find((p) => p.slug === "the-boujie-set")!;
  beforeEach(() => theSet.colorways.push(red));
  afterEach(() => theSet.colorways.splice(theSet.colorways.indexOf(red), 1));

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuses a Red Boujie Set line without asking Shopify", async () => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "true");
    const fetch = shopify();
    vi.stubGlobal("fetch", fetch);
    expect((await startCheckout([{ slug: "the-boujie-set", colorway: "Red", size: "S", qty: 1 }])).ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("startBoxCheckout", () => {
  const box = { handle: "signature-call", variants: { nodes: [{ id: "gid://shopify/ProductVariant/sig", availableForSale: true, quantityAvailable: null, price: { amount: "150.0" }, selectedOptions: [{ name: "Title", value: "Default Title" }] }] } };
  const withBox = (boxes: object[] = [box]) => ({ ok: true, status: 200, json: async () => ({ data: { products: { nodes: [{ handle: "the-romper", variants: { nodes: [node("Rose", "S"), node("Rose", "M", false)] } }, ...boxes] } } }) });
  const store = (cartAnswer: unknown = created, boxes?: object[]) => vi.fn(async (_url: string, init: { body: string }) => (init.body.includes("cartCreate") ? cartAnswer : withBox(boxes)));
  const order = {
    tier: "The Signature Call",
    pieces: [
      { slug: "the-romper", colorway: "Rose", size: "S" },
      { slug: "the-romper", colorway: "Rose", size: "S" },
    ],
    extras: { Slippers: "M (7 to 9)" },
    senderName: "Mia",
    recipientName: "Ana",
    note: "Happy holidays",
  };

  beforeEach(() => {
    vi.stubEnv("SHOPIFY_STORE_DOMAIN", "example.myshopify.com");
    vi.stubEnv("SHOPIFY_STOREFRONT_PUBLIC_TOKEN", "test-token");
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "true");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns the Shopify checkout address for the box", async () => {
    vi.stubGlobal("fetch", store());
    expect(await startBoxCheckout(order)).toEqual({ ok: true, url: "https://shop.example/checkouts/abc", cart: CART_ID });
  });

  it("attaches the gift details to the box line", async () => {
    const fetch = store();
    vi.stubGlobal("fetch", fetch);
    await startBoxCheckout(order);
    expect(JSON.parse(cartCalls(fetch)[0][1].body).variables.lines).toEqual([
      {
        merchandiseId: "gid://shopify/ProductVariant/sig",
        quantity: 1,
        attributes: [
          { key: "Piece 1", value: "The Romper, Rose, S" },
          { key: "Piece 2", value: "The Romper, Rose, S" },
          { key: "Slippers size", value: "M (7 to 9)" },
          { key: "To", value: "Ana" },
          { key: "From", value: "Mia" },
          { key: "Note", value: "Happy holidays" },
        ],
      },
    ]);
  });

  it("asks for a robe size before slippers in The Boujie Experience", async () => {
    vi.stubGlobal("fetch", store());
    const experience = { ...order, tier: "The Boujie Experience", pieces: [...order.pieces, order.pieces[0]] };
    expect(await startBoxCheckout(experience)).toEqual({ ok: false, message: "Choose a robe size." });
    expect(await startBoxCheckout({ ...experience, extras: { Robe: "S/M" } })).toEqual({ ok: false, message: "Choose a slipper size." });
  });

  it("says checkout opens soon while the switch is off", async () => {
    vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "");
    const fetch = store();
    vi.stubGlobal("fetch", fetch);
    expect(await startBoxCheckout(order)).toEqual({ ok: false, message: "Checkout opens soon." });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("says the box opens soon until it exists in Shopify", async () => {
    const fetch = store(created, []);
    vi.stubGlobal("fetch", fetch);
    expect(await startBoxCheckout(order)).toEqual({ ok: false, message: "This box opens soon." });
    expect(cartCalls(fetch)).toHaveLength(0);
  });

  it("refuses a sold-out piece by name", async () => {
    const fetch = store();
    vi.stubGlobal("fetch", fetch);
    const soldOut = { ...order, pieces: [order.pieces[0], { slug: "the-romper", colorway: "Rose", size: "M" }] };
    expect(await startBoxCheckout(soldOut)).toEqual({ ok: false, message: "The Romper in Rose, M is sold out" });
    expect(cartCalls(fetch)).toHaveLength(0);
  });

  it.each([
    ["the wrong number of pieces", { ...order, pieces: [order.pieces[0]] }],
    ["an unknown size", { ...order, pieces: [order.pieces[0], { slug: "the-romper", colorway: "Rose", size: "XXL" }] }],
    ["no slipper size", { ...order, extras: {} }],
    ["a slipper size that does not exist", { ...order, extras: { Slippers: "XXL" } }],
    ["an unknown box", { ...order, tier: "The Giant Call" }],
    ["a note over 300 characters", { ...order, note: "x".repeat(301) }],
    ["a name with control characters", { ...order, senderName: "Mia\u0007" }],
  ])("refuses %s without making a cart", async (_case, input) => {
    const fetch = store();
    vi.stubGlobal("fetch", fetch);
    expect((await startBoxCheckout(input)).ok).toBe(false);
    expect(cartCalls(fetch)).toHaveLength(0);
  });
});
