import { claimed, runCallJobs } from "@/lib/call-jobs";
import { creditCode, memoryStore, type Call, type CallStore } from "@/lib/calls";
import * as messagesModule from "@/lib/call-messages";
import * as mailModule from "@/lib/mail";
import type { Email } from "@/lib/mail";
import * as adminModule from "@/lib/shopify-admin";
import * as shopifyModule from "@/lib/shopify";
import { address, makeCall } from "../fixtures/call";

const sentAt = "2026-12-01T10:00:00.000Z";
const at = (iso: string) => new Date(iso);
const open = (change: Partial<Call> = {}) => makeCall({ sentAt, expiresAt: "2027-03-01T10:00:00.000Z", ...change });
const claim = { colorways: ["Rose"], sizes: ["M"], address, claimedAt: "2026-12-02T00:00:00.000Z", notified: false };
const catalog = { "the-romper": { priceCents: 4800, stock: { "Rose/M": 2 }, variants: { "Rose/M": "gid://shopify/ProductVariant/rose-m" } } };

let store: CallStore;
let mail: ReturnType<typeof vi.spyOn>;
let sendLink: ReturnType<typeof vi.spyOn>;
let order: ReturnType<typeof vi.spyOn>;
let giftCard: ReturnType<typeof vi.spyOn>;
const stored = async () => (await store.byId(makeCall().id))!;
const mailTo = (to: string) => (mail.mock.calls as [Email][]).filter(([m]) => m.to === to).map(([m]) => m.subject);

beforeEach(() => {
  vi.stubEnv("CALL_LINK_SECRET", "test-secret");
  vi.stubEnv("OWNER_EMAIL", "owner@boujiecall.com");
  store = memoryStore();
  mail = vi.spyOn(mailModule, "sendEmail").mockResolvedValue({ ok: true });
  sendLink = vi.spyOn(messagesModule, "sendLink").mockResolvedValue({ ok: true });
  order = vi.spyOn(adminModule, "createGiftOrder").mockResolvedValue({ ok: true, value: { id: "gid://shopify/Order/9", name: "#1050" } });
  giftCard = vi.spyOn(adminModule, "createGiftCard").mockResolvedValue({ ok: true, value: { id: "gid://shopify/GiftCard/3" } });
  vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue(catalog);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("robe and slipper sizes", () => {
  it("reach the shipping order and the owner's email", async () => {
    const call = open({ status: "claimed", claim: { ...claim, extras: { Robe: "S/M", Slippers: "M (7 to 9)" } } });
    await store.save(call);
    await claimed(call, store, catalog);
    expect(order).toHaveBeenCalledWith(expect.objectContaining({ extras: ["Robe, size S/M", "Slippers, size M (7 to 9)"] }));
    expect((mail.mock.calls as [Email][])[0][0].text).toContain("Robe, size S/M\nSlippers, size M (7 to 9)");
  });
});

describe("a link that never went out", () => {
  it("is sent again and recorded", async () => {
    await store.save(open({ deliveredAt: "" }));
    await runCallJobs(store, at("2026-12-01T12:00:00.000Z"));
    expect(sendLink).toHaveBeenCalledTimes(1);
    expect((await stored()).deliveredAt).not.toBe("");
  });
});

describe("the 48 hour reminder", () => {
  it("waits until 48 hours after the text", async () => {
    await store.save(open());
    await runCallJobs(store, at("2026-12-03T09:59:00.000Z"));
    expect(mail).not.toHaveBeenCalled();
  });

  it("emails the receiver once after 48 hours", async () => {
    await store.save(open());
    await runCallJobs(store, at("2026-12-03T10:00:00.000Z"));
    await runCallJobs(store, at("2026-12-04T10:00:00.000Z"));
    expect(mailTo("ana@example.com")).toEqual(["Your Call from Mia is waiting"]);
  });

  it("tries again the next day when the email fails", async () => {
    await store.save(open());
    mail.mockResolvedValueOnce({ ok: false, reason: "failed" });
    await runCallJobs(store, at("2026-12-03T10:00:00.000Z"));
    expect((await stored()).remindedAt).toBe("");
    await runCallJobs(store, at("2026-12-04T10:00:00.000Z"));
    expect((await stored()).remindedAt).not.toBe("");
  });
});

describe("the day 75 sender email", () => {
  it("waits until day 75", async () => {
    await store.save(open({ remindedAt: "2026-12-03T10:00:00.000Z" }));
    await runCallJobs(store, at("2027-02-14T09:00:00.000Z"));
    expect(mailTo("mia@example.com")).toEqual([]);
  });

  it("emails the sender once from day 75", async () => {
    await store.save(open({ remindedAt: "2026-12-03T10:00:00.000Z" }));
    await runCallJobs(store, at("2027-02-14T10:00:00.000Z"));
    await runCallJobs(store, at("2027-02-15T10:00:00.000Z"));
    expect(mailTo("mia@example.com")).toEqual(["Ana hasn't claimed your Call yet"]);
  });
});

describe("day 90", () => {
  const day90 = at("2027-03-01T10:00:00.000Z");

  it("expires the gift and issues the full amount as a gift card with the Call's own code", async () => {
    await store.save(open({ remindedAt: "x", nudgedAt: "y" }));
    await runCallJobs(store, day90);
    expect((await stored()).status).toBe("expired");
    expect(giftCard).toHaveBeenCalledWith(creditCode(makeCall().id), 7500, expect.stringContaining("#1001"));
  });

  it("emails the sender the code and records it", async () => {
    await store.save(open({ remindedAt: "x", nudgedAt: "y" }));
    await runCallJobs(store, day90);
    expect(mail).toHaveBeenCalledWith(expect.objectContaining({ to: "mia@example.com", subject: "Your Call to Ana is now store credit", text: expect.stringContaining(creditCode(makeCall().id)!) }));
    expect((await stored()).credit).toMatchObject({ giftCardId: "gid://shopify/GiftCard/3", emailed: true });
  });

  it("issues one gift card however often the job runs", async () => {
    await store.save(open({ remindedAt: "x", nudgedAt: "y" }));
    await runCallJobs(store, day90);
    await runCallJobs(store, at("2027-03-02T10:00:00.000Z"));
    expect(giftCard).toHaveBeenCalledTimes(1);
  });

  it("retries the gift card the next day when Shopify refuses", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    giftCard.mockResolvedValueOnce({ ok: false, reason: "failed" });
    await store.save(open({ remindedAt: "x", nudgedAt: "y" }));
    await runCallJobs(store, day90);
    expect((await stored()).credit).toBeUndefined();
    await runCallJobs(store, at("2027-03-02T10:00:00.000Z"));
    expect((await stored()).credit?.emailed).toBe(true);
  });

  it("resends the code without a second gift card when only the email failed", async () => {
    mail.mockResolvedValueOnce({ ok: false, reason: "failed" });
    await store.save(open({ remindedAt: "x", nudgedAt: "y" }));
    await runCallJobs(store, day90);
    await runCallJobs(store, at("2027-03-02T10:00:00.000Z"));
    expect(giftCard).toHaveBeenCalledTimes(1);
    expect(mailTo("mia@example.com")).toHaveLength(2);
  });

  it("never refunds: a claimed gift is left alone", async () => {
    await store.save(open({ status: "claimed", claim: { ...claim, notified: true, orderId: "#1050" } }));
    await runCallJobs(store, day90);
    expect(giftCard).not.toHaveBeenCalled();
  });
});

describe("after a claim", () => {
  const claimedCall = (change: Partial<Call> = {}) => open({ status: "claimed", claim, ...change });

  it("makes the Shopify order with the chosen variant and the receiver's address", async () => {
    await store.save(claimedCall());
    await claimed(claimedCall(), store, catalog);
    expect(order).toHaveBeenCalledWith(expect.objectContaining({ variantIds: ["gid://shopify/ProductVariant/rose-m"], address, paidOrder: "#1001" }));
    expect((await stored()).claim?.orderId).toBe("#1050");
  });

  it("ships the colour the receiver chose", async () => {
    const mocha = claimedCall({ claim: { ...claim, colorways: ["Mocha"] } });
    const withMocha = { "the-romper": { ...catalog["the-romper"], variants: { "Mocha/M": "gid://shopify/ProductVariant/mocha-m" } } };
    await store.save(mocha);
    await claimed(mocha, store, withMocha);
    expect(order).toHaveBeenCalledWith(expect.objectContaining({ variantIds: ["gid://shopify/ProductVariant/mocha-m"] }));
    expect(mail.mock.calls[0][0].text).toContain("The Romper, Mocha, size M");
  });

  it("ships a gift sent before receivers chose colours in the sender's colour", async () => {
    const older = claimedCall({ pieces: [{ slug: "the-romper", colorway: "Rose" }], claim: { sizes: ["M"], address, claimedAt: claim.claimedAt, notified: false } });
    await store.save(older);
    await claimed(older, store, catalog);
    expect(order).toHaveBeenCalledWith(expect.objectContaining({ variantIds: ["gid://shopify/ProductVariant/rose-m"] }));
  });

  it("tells the owner which order to ship", async () => {
    await store.save(claimedCall());
    await claimed(claimedCall(), store, catalog);
    const sent = mail.mock.calls[0][0];
    expect(sent.to).toBe("owner@boujiecall.com");
    expect(sent.text).toMatch(/The Romper, Rose, size M[\s\S]*Shopify order #1050 is ready to ship[\s\S]*12 Main St[\s\S]*Atlanta, GA 30303/);
    expect((await stored()).claim?.notified).toBe(true);
  });

  it("asks the owner to make the order by hand when Shopify refuses, and never tries again", async () => {
    order.mockResolvedValue({ ok: false, reason: "not configured" });
    await store.save(claimedCall());
    await claimed(claimedCall(), store, catalog);
    expect(mail.mock.calls[0][0].text).toContain("Create it by hand in Shopify");
    expect((await stored()).claim?.orderId).toBe("manual");
  });

  it("resends a failed owner email the next day without a second order", async () => {
    mail.mockResolvedValueOnce({ ok: false, reason: "failed" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await store.save(claimedCall());
    await claimed(claimedCall(), store, catalog);
    await runCallJobs(store, at("2026-12-03T15:00:00.000Z"));
    expect(order).toHaveBeenCalledTimes(1);
    expect(mailTo("owner@boujiecall.com")).toHaveLength(2);
    expect((await stored()).claim?.notified).toBe(true);
  });

  it("shows HTML in a name as text in the owner email", async () => {
    const hostile = claimedCall({ claim: { ...claim, address: { ...address, name: "<b>Ana</b>" } } });
    await store.save(hostile);
    await claimed(hostile, store, catalog);
    expect(mail.mock.calls[0][0].html).not.toContain("<b>");
  });
});

describe("the job itself", () => {
  it("leaves pending gifts alone", async () => {
    await store.save(open({ status: "pending", deliveredAt: "" }));
    expect(await runCallJobs(store, at("2027-06-01T00:00:00.000Z"))).toEqual({ checked: 0, failed: 0 });
  });

  it("keeps going when one gift fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await store.save(open({ id: "a", deliveredAt: "" }));
    await store.save(open({ id: "b", deliveredAt: "" }));
    sendLink.mockRejectedValueOnce(new Error("boom"));
    expect(await runCallJobs(store, at("2026-12-01T12:00:00.000Z"))).toEqual({ checked: 2, failed: 1 });
    expect(sendLink).toHaveBeenCalledTimes(2);
  });
});
