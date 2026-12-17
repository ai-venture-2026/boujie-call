import { products } from "@/lib/products";
import { linkFor, memoryStore, type CallStore } from "@/lib/calls";
import { claimCall } from "@/lib/claim";
import * as storeModule from "@/lib/call-store";
import * as jobsModule from "@/lib/call-jobs";
import * as shopifyModule from "@/lib/shopify";
import { address, makeCall } from "../fixtures/call";

vi.stubEnv("CALL_LINK_SECRET", "test-secret");
const { token, tokenHash } = linkFor("c1")!;
const other = linkFor("c2")!;
const call = makeCall({ id: "c1", tokenHash });
const input = { colorways: ["Rose"], sizes: ["M"], address };
const twoPieces = [{ slug: "the-romper" }, { slug: "the-slip-dress" }];
const catalog = {
  "the-romper": { priceCents: 4800, stock: { "Rose/M": 2, "Rose/S": 0, "Rose/L": 1 } },
  "the-slip-dress": { priceCents: 4800, stock: { "After Dark/L": 3 } },
};

let store: CallStore;
let claimed: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  store = memoryStore();
  await store.save(call);
  vi.spyOn(storeModule, "getCallStore").mockReturnValue(store);
  vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue(catalog);
  claimed = vi.spyOn(jobsModule, "claimed").mockResolvedValue();
  vi.stubEnv("OWNER_EMAIL", "owner@boujiecall.com");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv("CALL_LINK_SECRET", "test-secret");
});

describe("claimCall", () => {
  it("saves the claim", async () => {
    expect(await claimCall(token, input)).toEqual({ ok: true });
    expect(await store.byTokenHash(tokenHash)).toMatchObject({ status: "claimed", claim: { colorways: ["Rose"], sizes: ["M"], address } });
  });

  it("hands the claim on to make the Shopify order and tell the owner", async () => {
    await claimCall(token, input);
    expect(claimed).toHaveBeenCalledWith(expect.objectContaining({ id: "c1", status: "claimed", claim: expect.objectContaining({ colorways: ["Rose"], sizes: ["M"] }) }), store, catalog);
  });

  it("takes one colour and one size per piece", async () => {
    await store.save({ ...call, pieces: twoPieces });
    expect(await claimCall(token, { colorways: ["Rose", "After Dark"], sizes: ["M", "L"], address })).toEqual({ ok: true });
    expect((await store.byTokenHash(tokenHash))?.claim).toMatchObject({ colorways: ["Rose", "After Dark"], sizes: ["M", "L"] });
  });

  it("names the piece still missing a colour", async () => {
    await store.save({ ...call, pieces: twoPieces });
    expect(await claimCall(token, { colorways: ["Rose"], sizes: ["M", "L"], address })).toEqual({ ok: false, message: "Choose your colour for The Slip Dress." });
  });

  it("names the piece still missing a size", async () => {
    await store.save({ ...call, pieces: twoPieces });
    expect(await claimCall(token, { colorways: ["Rose", "After Dark"], sizes: ["M"], address })).toEqual({ ok: false, message: "Choose your size for The Slip Dress." });
  });

  it("takes the robe and slipper sizes of The Boujie Experience", async () => {
    await store.save({ ...call, tier: "The Boujie Experience" });
    const extras = { Robe: "L/XL", Slippers: "S (6 to 7.5)" };
    expect(await claimCall(token, { ...input, extras: { ...extras, Candle: "Huge" } })).toEqual({ ok: true });
    expect((await store.byTokenHash(tokenHash))?.claim?.extras).toEqual(extras);
  });

  it.each([
    ["no robe size", { Slippers: "M (7 to 9)" }, "Choose your robe size."],
    ["no slipper size", { Robe: "XS" }, "Choose your slipper size."],
    ["a robe size that does not exist", { Robe: "XXL", Slippers: "M (7 to 9)" }, "Choose your robe size."],
  ])("refuses %s and keeps the gift open", async (_case, extras, message) => {
    await store.save({ ...call, tier: "The Boujie Experience" });
    expect(await claimCall(token, { ...input, extras })).toEqual({ ok: false, message });
    expect((await store.byTokenHash(tokenHash))?.status).toBe("sent");
  });

  it("asks for a colour first", async () => {
    expect(await claimCall(token, { ...input, colorways: [] })).toEqual({ ok: false, message: "Choose your colour." });
  });

  it("refuses a colour the piece does not come in", async () => {
    expect(await claimCall(token, { ...input, colorways: ["Neon"] })).toEqual({ ok: false, message: "Choose your colour." });
  });

  it("refuses a colour still to come", async () => {
    const romper = products.find((p) => p.slug === "the-romper")!;
    const red = { name: "Red", hex: "#9f1d35", images: [], comingSoon: true };
    romper.colorways.push(red);
    try {
      expect(await claimCall(token, { ...input, colorways: ["Red"] })).toEqual({ ok: false, message: "Choose your colour." });
    } finally {
      romper.colorways.splice(romper.colorways.indexOf(red), 1);
    }
  });

  it("refuses a second claim of the same link", async () => {
    await claimCall(token, input);
    expect(await claimCall(token, { ...input, sizes: ["L"] })).toEqual({ ok: false, message: "This gift has already been claimed." });
    expect((await store.byTokenHash(tokenHash))?.claim?.sizes).toEqual(["M"]);
  });

  it("lets only one of two claims at the same moment win", async () => {
    const results = await Promise.all([claimCall(token, input), claimCall(token, { ...input, sizes: ["L"] })]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(claimed).toHaveBeenCalledTimes(1);
  });

  it("gives one message for a link that matches no gift", async () => {
    expect(await claimCall(other.token, input)).toEqual({ ok: false, message: "This link doesn't match a gift." });
  });

  it("refuses a malformed link without looking it up", async () => {
    const lookup = vi.spyOn(store, "byTokenHash");
    expect(await claimCall("../../etc", input)).toEqual({ ok: false, message: "This link doesn't match a gift." });
    expect(lookup).not.toHaveBeenCalled();
  });

  it("treats an unpaid gift as no gift", async () => {
    await store.save({ ...call, status: "pending" });
    expect(await claimCall(token, input)).toEqual({ ok: false, message: "This link doesn't match a gift." });
  });

  it.each([
    ["past its expiry", "2020-01-01T00:00:00.000Z"],
    ["with an unreadable expiry", "not a date"],
  ])("refuses a gift %s", async (_, expiresAt) => {
    await store.save({ ...call, expiresAt });
    expect(await claimCall(token, input)).toEqual({ ok: false, message: "This gift link has expired." });
  });

  it("refuses a size the piece does not come in", async () => {
    expect(await claimCall(token, { ...input, sizes: ["XXL"] })).toEqual({ ok: false, message: "Choose your size." });
  });

  it("refuses a sold out size", async () => {
    expect(await claimCall(token, { ...input, sizes: ["S"] })).toEqual({ ok: false, message: "The Romper in Rose is sold out in S. Choose another size or colour." });
  });

  it("refuses when Shopify cannot confirm the size", async () => {
    vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue(null);
    expect(await claimCall(token, input)).toEqual({ ok: false, message: "We couldn't check your size. Please try again." });
  });

  it.each([
    ["street", { line1: " " }, "Enter your street address."],
    ["state", { state: "ON" }, "Choose your state."],
    ["ZIP", { zip: "3030" }, "Enter a 5 digit ZIP code."],
    ["street over its limit", { line1: "1".repeat(101) }, "Enter your street address."],
  ])("names a missing or wrong %s", async (_, change, message) => {
    expect(await claimCall(token, { ...input, address: { ...address, ...change } })).toEqual({ ok: false, message });
  });

  it("keeps line breaks out of the saved address", async () => {
    await claimCall(token, { ...input, address: { ...address, line1: "12 Main St\nBcc: x@y.z" } });
    expect((await store.byTokenHash(tokenHash))?.claim?.address.line1).toBe("12 Main St Bcc: x@y.z");
  });

  it("says claiming opens soon without a store or an owner email", async () => {
    vi.stubEnv("OWNER_EMAIL", "");
    expect(await claimCall(token, input)).toEqual({ ok: false, message: "Claiming opens soon." });
  });

  it.each([null, "x", [], { sizes: {}, address: [] }])("refuses a hostile form %j", async (bad) => {
    expect((await claimCall(token, bad as never)).ok).toBe(false);
  });
});
