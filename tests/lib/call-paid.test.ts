import { createHmac } from "node:crypto";
import { callIdOf, callPaid, verifyShopify } from "@/lib/call-paid";
import { linkFor, memoryStore, type CallStore } from "@/lib/calls";
import * as messagesModule from "@/lib/call-messages";
import * as storeModule from "@/lib/call-store";
import { makeCall } from "../fixtures/call";

const SECRET = "webhook-secret";
const now = new Date("2026-12-09T15:00:00.000Z");
const id = makeCall().id;
const order = { name: "#1042", total_price: "150.00", line_items: [{ properties: [{ name: "_call", value: id }, { name: "To", value: "Ana" }] }] };
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("base64");
const post = (payload: unknown = order) => {
  const body = JSON.stringify(payload);
  return callPaid(body, sign(body), now);
};

let store: CallStore;
let sendLink: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  vi.stubEnv("SHOPIFY_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("CALL_LINK_SECRET", "test-secret");
  store = memoryStore();
  await store.save(makeCall({ status: "pending", tokenHash: "", sentAt: "", expiresAt: "", deliveredAt: "", orderId: "", paidCents: 0 }));
  vi.spyOn(storeModule, "getCallStore").mockReturnValue(store);
  sendLink = vi.spyOn(messagesModule, "sendLink").mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("verifyShopify", () => {
  it("accepts Shopify's signature", () => {
    expect(verifyShopify("{}", sign("{}"))).toBe(true);
  });

  it.each([
    ["a changed body", "{ }", sign("{}")],
    ["no signature", "{}", null],
    ["a short signature", "{}", "abc"],
  ])("refuses %s", (_, body, signature) => {
    expect(verifyShopify(body, signature)).toBe(false);
  });

  it("refuses everything without the secret", () => {
    vi.stubEnv("SHOPIFY_WEBHOOK_SECRET", "");
    expect(verifyShopify("{}", sign("{}"))).toBe(false);
  });
});

describe("callIdOf", () => {
  it("reads the hidden _call property from the box line", () => {
    expect(callIdOf(order)).toBe(id);
  });

  it("finds nothing in an ordinary order", () => {
    expect(callIdOf({ line_items: [{ properties: [{ name: "Piece 1", value: "x" }] }] })).toBeNull();
  });
});

describe("the paid-order webhook", () => {
  it("refuses an unsigned request without touching the gift", async () => {
    expect(await callPaid(JSON.stringify(order), "forged", now)).toBe(401);
    expect((await store.byId(id))?.status).toBe("pending");
  });

  it("marks the gift sent with its link, the order, the amount and a 90 day expiry", async () => {
    expect(await post()).toBe(200);
    expect(await store.byId(id)).toMatchObject({ status: "sent", tokenHash: linkFor(id)!.tokenHash, orderId: "#1042", paidCents: 15000, sentAt: now.toISOString(), expiresAt: "2027-03-09T15:00:00.000Z" });
  });

  it("sends the receiver the claim link and records it", async () => {
    await post();
    expect(sendLink).toHaveBeenCalledWith(expect.objectContaining({ id }), expect.stringMatching(new RegExp(`/call/${linkFor(id)!.token}$`)));
    expect((await store.byId(id))?.deliveredAt).not.toBe("");
  });

  it("leaves the link for the daily job when sending fails", async () => {
    sendLink.mockResolvedValue({ ok: false, reason: "failed" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await post()).toBe(200);
    expect(await store.byId(id)).toMatchObject({ status: "sent", deliveredAt: "" });
  });

  it("sends the link once when Shopify repeats the webhook", async () => {
    await Promise.all([post(), post()]);
    await post();
    expect(sendLink).toHaveBeenCalledTimes(1);
  });

  it("ignores orders that are not Calls", async () => {
    expect(await post({ name: "#1043", line_items: [] })).toBe(200);
    expect(sendLink).not.toHaveBeenCalled();
  });

  it("ignores an unknown gift id", async () => {
    expect(await post({ ...order, line_items: [{ properties: [{ name: "_call", value: "nope" }] }] })).toBe(200);
  });

  it("asks Shopify to retry while Send a Call is not set up", async () => {
    vi.stubEnv("CALL_LINK_SECRET", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await post()).toBe(503);
    expect((await store.byId(id))?.status).toBe("pending");
  });
});
