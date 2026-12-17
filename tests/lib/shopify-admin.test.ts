import { createGiftCard, createGiftOrder, forgetAdminToken } from "@/lib/shopify-admin";
import { address } from "../fixtures/call";

const answer = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data }) });
const token = (access_token = "shpat_fresh", expires_in = 86399) => Promise.resolve({ ok: true, status: 200, json: async () => ({ access_token, scope: "write_draft_orders", expires_in }) });
const TOKEN_URL = "https://boujie.myshopify.com/admin/oauth/access_token";
const gift = { variantIds: ["gid://shopify/ProductVariant/rose-m"], extras: [], address, callId: "c1", paidOrder: "#1001", from: "Mia", to: "Ana" };
let fetchMock: ReturnType<typeof vi.fn>;
// Admin calls only, without the token requests.
const adminCalls = () => fetchMock.mock.calls.filter(([url]) => url !== TOKEN_URL);
const sent = (i: number) => JSON.parse(adminCalls()[i][1].body);

beforeEach(() => {
  vi.stubEnv("SHOPIFY_CLIENT_ID", "client-id");
  vi.stubEnv("SHOPIFY_CLIENT_SECRET", "client-secret");
  vi.stubEnv("SHOPIFY_STORE_DOMAIN", "boujie.myshopify.com");
  forgetAdminToken();
  fetchMock = vi.fn().mockImplementation((url: string) => (url === TOKEN_URL ? token() : Promise.reject(new Error("unexpected call"))));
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
      .mockReturnValueOnce(token())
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

  it("puts the robe and slipper sizes in the order note for packing", async () => {
    await createGiftOrder({ ...gift, extras: ["Robe, size S/M", "Slippers, size M (7 to 9)"] });
    expect(sent(0).variables.input.note).toBe("Send a Call from Mia to Ana. Paid with order #1001. Also pack: Robe, size S/M; Slippers, size M (7 to 9).");
  });

  it("completes the draft so it shows as an order to ship", async () => {
    await createGiftOrder(gift);
    expect(sent(1).variables).toEqual({ id: "gid://shopify/DraftOrder/1" });
    expect(adminCalls()[1][0]).toBe("https://boujie.myshopify.com/admin/api/2026-07/graphql.json");
    expect(adminCalls()[1][1].headers["X-Shopify-Access-Token"]).toBe("shpat_fresh");
  });

  it("reports Shopify's refusal as failed", async () => {
    forgetAdminToken();
    fetchMock.mockReset().mockImplementation((url: string) => (url === TOKEN_URL ? token() : answer({ draftOrderCreate: { draftOrder: null, userErrors: [{ message: "Variant is invalid" }] } })));
    expect(await createGiftOrder(gift)).toEqual({ ok: false, reason: "failed" });
  });

  it("does nothing without the app's Client ID and secret", async () => {
    vi.stubEnv("SHOPIFY_CLIENT_SECRET", "");
    expect(await createGiftOrder(gift)).toEqual({ ok: false, reason: "not configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("createGiftCard", () => {
  it("issues the amount under our code with no expiry date", async () => {
    fetchMock.mockReturnValueOnce(token()).mockReturnValueOnce(answer({ giftCardCreate: { giftCard: { id: "gid://shopify/GiftCard/3" }, userErrors: [] } }));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: true, value: { id: "gid://shopify/GiftCard/3" } });
    expect(sent(0).variables.input).toEqual({ code: "ABCD2345EFGH6789", initialValue: "150.00", note: "note" });
  });

  it("counts a code already taken as the card made on an earlier try", async () => {
    fetchMock.mockReturnValueOnce(token()).mockReturnValueOnce(answer({ giftCardCreate: { giftCard: null, userErrors: [{ message: "Code has already been taken", code: "TAKEN" }] } }));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: true, value: { id: "" } });
  });

  it("reports an unreachable Shopify as failed", async () => {
    fetchMock.mockReturnValueOnce(token()).mockRejectedValueOnce(new Error("offline"));
    expect(await createGiftCard("ABCD2345EFGH6789", 15000, "note")).toEqual({ ok: false, reason: "failed" });
  });
});

describe("the app's sign-in", () => {
  const card = () => answer({ giftCardCreate: { giftCard: { id: "gid://shopify/GiftCard/3" }, userErrors: [] } });
  const tokenCalls = () => fetchMock.mock.calls.filter(([url]) => url === TOKEN_URL);

  it("trades the Client ID and secret for a token", async () => {
    fetchMock.mockReturnValueOnce(token()).mockReturnValueOnce(card());
    await createGiftCard("ABCD2345EFGH6789", 15000, "note");
    const body = new URLSearchParams(tokenCalls()[0][1].body);
    expect(Object.fromEntries(body)).toEqual({ grant_type: "client_credentials", client_id: "client-id", client_secret: "client-secret" });
  });

  it("reuses the token until it is close to running out", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation((url: string) => (url === TOKEN_URL ? token() : card()));
    await createGiftCard("A", 100, "n");
    vi.advanceTimersByTime(23 * 60 * 60 * 1000);
    await createGiftCard("B", 100, "n");
    expect(tokenCalls()).toHaveLength(1);
    vi.advanceTimersByTime(56 * 60 * 1000);
    await createGiftCard("C", 100, "n");
    expect(tokenCalls()).toHaveLength(2);
    vi.useRealTimers();
  });

  it("asks for one token when several calls arrive together", async () => {
    fetchMock.mockImplementation((url: string) => (url === TOKEN_URL ? token() : card()));
    await Promise.all([createGiftCard("A", 100, "n"), createGiftCard("B", 100, "n"), createGiftCard("C", 100, "n")]);
    expect(tokenCalls()).toHaveLength(1);
  });

  it("gets a fresh token and tries once more when Shopify rejects the old one", async () => {
    fetchMock
      .mockReturnValueOnce(token("old"))
      .mockReturnValueOnce(Promise.resolve({ ok: false, status: 401, json: async () => ({}) }))
      .mockReturnValueOnce(token("new"))
      .mockReturnValueOnce(card());
    expect(await createGiftCard("A", 100, "n")).toEqual({ ok: true, value: { id: "gid://shopify/GiftCard/3" } });
    expect(adminCalls()[1][1].headers["X-Shopify-Access-Token"]).toBe("new");
  });

  it("reports failed when Shopify refuses the Client ID and secret", async () => {
    fetchMock.mockReturnValueOnce(Promise.resolve({ ok: false, status: 400, json: async () => ({ error: "shop_not_permitted" }) }));
    expect(await createGiftCard("A", 100, "n")).toEqual({ ok: false, reason: "failed" });
    expect(adminCalls()).toHaveLength(0);
  });
});
