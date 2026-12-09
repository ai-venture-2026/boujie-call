import { createGiftCard, createGiftOrder } from "@/lib/shopify-admin";
import { address } from "../fixtures/call";

const answer = (data: unknown) => Promise.resolve({ ok: true, json: async () => ({ data }) });
const gift = { variantIds: ["gid://shopify/ProductVariant/rose-m"], address, callId: "c1", paidOrder: "#1001", from: "Mia", to: "Ana" };
let fetchMock: ReturnType<typeof vi.fn>;
const sent = (i: number) => JSON.parse(fetchMock.mock.calls[i][1].body);

beforeEach(() => {
  vi.stubEnv("SHOPIFY_ADMIN_TOKEN", "shpat_test");
  vi.stubEnv("SHOPIFY_STORE_DOMAIN", "boujie.myshopify.com");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("createGiftOrder", () => {
  beforeEach(() => {
    fetchMock
      .mockReturnValueOnce(answer({ draftOrderCreate: { draftOrder: { id: "gid://shopify/DraftOrder/1" }, userErrors: [] } }))
      .mockReturnValueOnce(answer({ draftOrderComplete: { draftOrder: { order: { id: "gid://shopify/Order/9", name: "#1050" } }, userErrors: [] } }));
  });

  it("makes a $0 order for the chosen pieces, shipped to the receiver", async () => {
    expect(await createGiftOrder(gift)).toEqual({ ok: true, value: { id: "gid://shopify/Order/9", name: "#1050" } });
    const { input } = sent(0).variables;
    expect(input.lineItems).toEqual([{ variantId: "gid://shopify/ProductVariant/rose-m", quantity: 1 }]);
    expect(input.appliedDiscount).toMatchObject({ valueType: "PERCENTAGE", value: 100 });
    expect(input.shippingLine.priceWithCurrency).toEqual({ amount: "0.00", currencyCode: "USD" });
    expect(input.shippingAddress).toMatchObject({ firstName: "Ana", lastName: "Cruz", address1: "12 Main St", city: "Atlanta", provinceCode: "GA", zip: "30303", countryCode: "US" });
    expect(input.note).toContain("#1001");
  });

  it("completes the draft so it shows as an order to ship", async () => {
    await createGiftOrder(gift);
    expect(sent(1).variables).toEqual({ id: "gid://shopify/DraftOrder/1" });
    expect(fetchMock.mock.calls[1][0]).toBe("https://boujie.myshopify.com/admin/api/2026-07/graphql.json");
    expect(fetchMock.mock.calls[1][1].headers["X-Shopify-Access-Token"]).toBe("shpat_test");
  });

  it("reports Shopify's refusal as failed", async () => {
    fetchMock.mockReset().mockReturnValueOnce(answer({ draftOrderCreate: { draftOrder: null, userErrors: [{ message: "Variant is invalid" }] } }));
    expect(await createGiftOrder(gift)).toEqual({ ok: false, reason: "failed" });
  });

  it("does nothing without the Admin token", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_TOKEN", "");
    expect(await createGiftOrder(gift)).toEqual({ ok: false, reason: "not configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("createGiftCard", () => {
  it("issues the amount under our code with no expiry date", async () => {
    fetchMock.mockReturnValueOnce(answer({ giftCardCreate: { giftCard: { id: "gid://shopify/GiftCard/3" }, userErrors: [] } }));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: true, value: { id: "gid://shopify/GiftCard/3" } });
    expect(sent(0).variables.input).toEqual({ code: "ABCD2345EFGH6789", initialValue: "150.00", note: "note" });
  });

  it("counts a code already taken as the card made on an earlier try", async () => {
    fetchMock.mockReturnValueOnce(answer({ giftCardCreate: { giftCard: null, userErrors: [{ message: "Code has already been taken", code: "TAKEN" }] } }));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: true, value: { id: "" } });
  });

  it("reports an unreachable Shopify as failed", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: false, reason: "failed" });
  });
});
