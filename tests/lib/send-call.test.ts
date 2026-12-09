import { products } from "@/lib/products";
import { memoryStore, type CallStore } from "@/lib/calls";
import { startCall } from "@/lib/send-call";
import * as storeModule from "@/lib/call-store";
import * as mailModule from "@/lib/mail";
import * as shopifyModule from "@/lib/shopify";

const gift = {
  tier: "The Signature Call",
  pieces: [
    { slug: "the-romper", colorway: "Rose" },
    { slug: "the-slip-dress", colorway: "After Dark" },
  ],
  senderName: "Mia",
  senderEmail: "mia@example.com",
  recipientName: "Ana",
  recipientPhone: "(404) 555-0123",
  recipientEmail: "ana@example.com",
  note: "Happy birthday, love you",
};
const catalog = {
  "the-romper": { priceCents: 4800, stock: { "Rose/M": 2 } },
  "the-slip-dress": { priceCents: 4800, stock: {} },
  "signature-call": { priceCents: 15000, stock: {}, single: "gid://shopify/ProductVariant/box", call: "gid://shopify/ProductVariant/call" },
};

let store: CallStore;
let saved: ReturnType<typeof vi.spyOn>;
let fetchMock: ReturnType<typeof vi.fn>;
const cartLines = () => JSON.parse(fetchMock.mock.calls[0][1].body).variables.lines;

beforeEach(() => {
  store = memoryStore();
  saved = vi.spyOn(store, "save");
  vi.spyOn(storeModule, "getCallStore").mockReturnValue(store);
  vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue(catalog);
  fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { cartCreate: { cart: { id: "gid://shopify/Cart/1", checkoutUrl: "https://shop.example/checkouts/call" }, userErrors: [] } } }) });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("SEND_A_CALL_ENABLED", "true");
  vi.stubEnv("SHOPIFY_CHECKOUT_ENABLED", "true");
  vi.stubEnv("CALL_LINK_SECRET", "test-secret");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("startCall", () => {
  it("opens Shopify checkout", async () => {
    expect(await startCall(gift)).toEqual({ ok: true, url: "https://shop.example/checkouts/call", cart: "gid://shopify/Cart/1" });
  });

  it("saves the gift as waiting for payment, with every piece and the phone in +1 form", async () => {
    await startCall(gift);
    expect(saved.mock.calls[0][0]).toMatchObject({ tier: "The Signature Call", pieces: gift.pieces, recipientPhone: "+14045550123", status: "pending", tokenHash: "" });
  });

  it("buys the box's Send a Call variant, tagged with the gift's id", async () => {
    await startCall(gift);
    const [line] = cartLines();
    expect(line.merchandiseId).toBe("gid://shopify/ProductVariant/call");
    expect(line.attributes).toContainEqual({ key: "_call", value: saved.mock.calls[0][0].id });
    expect(line.attributes).toContainEqual({ key: "Piece 2", value: "The Slip Dress, After Dark" });
  });

  it("keeps the note and the receiver's contact details out of Shopify", async () => {
    await startCall(gift);
    const body = fetchMock.mock.calls[0][1].body;
    expect(body).not.toContain("Happy birthday");
    expect(body).not.toContain("ana@example.com");
    expect(body).not.toContain("+1404");
  });

  it("sends no message before payment", async () => {
    const mail = vi.spyOn(mailModule, "sendEmail");
    await startCall(gift);
    expect(mail).not.toHaveBeenCalled();
  });

  it("never hands a claim link to the sender", async () => {
    expect(JSON.stringify(await startCall(gift))).not.toMatch(/\/call\//);
  });

  it.each([
    ["the switch is off", "SEND_A_CALL_ENABLED"],
    ["checkout is off", "SHOPIFY_CHECKOUT_ENABLED"],
    ["the link secret is missing", "CALL_LINK_SECRET"],
  ])("stays closed while %s", async (_, name) => {
    vi.stubEnv(name, "");
    expect(await startCall(gift)).toEqual({ ok: false, message: "Send a Call opens soon." });
    expect(saved).not.toHaveBeenCalled();
  });

  it("stays closed until the box has a Send a Call variant", async () => {
    vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue({ ...catalog, "signature-call": { priceCents: 15000, stock: {}, single: "gid://shopify/ProductVariant/box" } });
    expect(await startCall(gift)).toEqual({ ok: false, message: "Send a Call opens soon." });
    expect(saved).not.toHaveBeenCalled();
  });

  it.each([
    ["one piece too few", { pieces: gift.pieces.slice(0, 1) }, "Choose 2 pieces."],
    ["an unknown tier", { tier: "The Gold Call" }, "Choose a Call."],
    ["an unknown piece", { pieces: [gift.pieces[0], { slug: "the-robe", colorway: "Rose" }] }, "Choose a piece."],
    ["an unknown colour", { pieces: [gift.pieces[0], { slug: "the-romper", colorway: "Lilac" }] }, "Choose a colour."],
    ["a name with a line break", { senderName: "Mia\nBcc: x@y.z" }, "Enter your name."],
    ["a phone outside the US", { recipientPhone: "+44 20 7946 0958" }, "Enter their US mobile number."],
    ["a malformed email", { recipientEmail: "ana@" }, "Enter their email address."],
    ["an empty note", { note: "  " }, "Write them a note."],
    ["a note over 300 characters", { note: "x".repeat(301) }, "Keep the note under 300 characters."],
  ])("refuses %s", async (_, change, message) => {
    expect(await startCall({ ...gift, ...change })).toEqual({ ok: false, message });
    expect(saved).not.toHaveBeenCalled();
  });

  it("refuses a piece Shopify does not sell yet", async () => {
    expect(await startCall({ ...gift, pieces: [gift.pieces[0], { slug: "the-boujie-set", colorway: "Rose" }] })).toEqual({ ok: false, message: "The Boujie Set isn't available to send yet." });
  });

  it("asks to try again when Shopify cannot be read", async () => {
    vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue(null);
    expect(await startCall(gift)).toEqual({ ok: false, message: "We couldn't open checkout. Please try again." });
  });

  it("refuses a hostile form", async () => {
    expect((await startCall(null as never)).ok).toBe(false);
  });
});

describe("Coming soon colours as gifts", () => {
  const red = { name: "Red", hex: "#9f1d35", images: [], comingSoon: true };
  const theSet = products.find((p) => p.slug === "the-boujie-set")!;
  beforeEach(() => theSet.colorways.push(red));
  afterEach(() => theSet.colorways.splice(theSet.colorways.indexOf(red), 1));

  it("refuses a Red Boujie Set gift", async () => {
    expect(await startCall({ ...gift, pieces: [gift.pieces[0], { slug: "the-boujie-set", colorway: "Red" }] })).toEqual({ ok: false, message: "Choose a colour." });
  });
});
