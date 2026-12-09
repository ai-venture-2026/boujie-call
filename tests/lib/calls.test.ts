import { createHash } from "node:crypto";
import { afterDays, claimUrl, creditCode, hashToken, isExpired, linkFor, memoryStore, usPhone } from "@/lib/calls";
import { SITE_URL } from "@/lib/content";
import { address, makeCall } from "../fixtures/call";

beforeEach(() => vi.stubEnv("CALL_LINK_SECRET", "test-secret"));
afterEach(() => vi.unstubAllEnvs());

const claim = { sizes: ["M"], address, claimedAt: "2026-12-02T00:00:00.000Z", notified: false };
const now = new Date("2026-12-02T00:00:00.000Z");

describe("claim links", () => {
  it("makes a 43 character url safe token", () => {
    expect(linkFor("a")?.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("rebuilds the same link for the same Call", () => {
    expect(linkFor("a")).toEqual(linkFor("a"));
  });

  it("gives every Call its own link", () => {
    expect(linkFor("a")?.token).not.toBe(linkFor("b")?.token);
  });

  it("keeps only the token's SHA-256 hash", () => {
    const link = linkFor("a")!;
    expect(link.tokenHash).toBe(createHash("sha256").update(link.token).digest("hex"));
  });

  it("changes every link when the secret changes", () => {
    const before = linkFor("a")?.token;
    vi.stubEnv("CALL_LINK_SECRET", "another");
    expect(linkFor("a")?.token).not.toBe(before);
  });

  it("makes no link without the secret", () => {
    vi.stubEnv("CALL_LINK_SECRET", "");
    expect(linkFor("a")).toBeNull();
  });

  it("points at the claim page", () => {
    expect(claimUrl("abc")).toBe(`${SITE_URL}/call/abc`);
  });
});

describe("store credit codes", () => {
  it("makes a 16 character code without look-alike letters", () => {
    expect(creditCode("a")).toMatch(/^[A-HJ-NP-Z2-9]{16}$/);
  });

  it("rebuilds the same code for the same Call", () => {
    expect(creditCode("a")).toBe(creditCode("a"));
  });

  it("differs from Call to Call", () => {
    expect(creditCode("a")).not.toBe(creditCode("b"));
  });
});

describe("usPhone", () => {
  it.each(["(404) 555-0123", "404-555-0123", "+1 404 555 0123", "14045550123"])("reads %s", (value) => {
    expect(usPhone(value)).toBe("+14045550123");
  });

  it.each(["555-0123", "+44 20 7946 0958", "104-555-0123", "404-155-0123", "404 555 0123 ext 2", "", 4045550123])("refuses %j", (value) => {
    expect(usPhone(value)).toBeNull();
  });
});

describe("expiry", () => {
  it("counts days from a date", () => {
    expect(afterDays("2026-12-01T00:00:00.000Z", 90).toISOString()).toBe("2027-03-01T00:00:00.000Z");
  });

  it("treats an unreadable expiry as expired", () => {
    expect(isExpired(makeCall({ expiresAt: "" }))).toBe(true);
  });
});

describe("memoryStore", () => {
  it("finds a saved Call by id and by token hash", async () => {
    const store = memoryStore();
    await store.save(makeCall({ tokenHash: "abc" }));
    expect([(await store.byId(makeCall().id))?.id, (await store.byTokenHash("abc"))?.id]).toEqual([makeCall().id, makeCall().id]);
  });

  it("finds nothing for an empty or unknown hash", async () => {
    const store = memoryStore();
    await store.save(makeCall({ tokenHash: "" }));
    expect([await store.byTokenHash(""), await store.byTokenHash("nope")]).toEqual([null, null]);
  });

  it("marks a pending Call sent only once", async () => {
    const store = memoryStore();
    await store.save(makeCall({ status: "pending", tokenHash: "" }));
    const paid = { tokenHash: "t", sentAt: "2026-12-01T00:00:00.000Z", expiresAt: "2027-03-01T00:00:00.000Z", orderId: "#1", paidCents: 7500 };
    expect([await store.markSent(makeCall().id, paid), await store.markSent(makeCall().id, { ...paid, tokenHash: "u" })]).toEqual([true, false]);
    expect((await store.byId(makeCall().id))?.tokenHash).toBe("t");
  });

  it("claims a Call only once", async () => {
    const store = memoryStore();
    await store.save(makeCall());
    expect([await store.claim("h", claim, now), await store.claim("h", claim, now)]).toEqual([true, false]);
  });

  it("refuses a claim after the expiry", async () => {
    const store = memoryStore();
    await store.save(makeCall({ expiresAt: "2026-12-01T23:59:59.000Z" }));
    expect(await store.claim("h", claim, now)).toBe(false);
  });

  it("expires a Call only after its expiry, and only once", async () => {
    const store = memoryStore();
    await store.save(makeCall({ expiresAt: "2026-12-03T00:00:00.000Z" }));
    expect(await store.expire(makeCall().id, now)).toBe(false);
    const later = new Date("2026-12-04T00:00:00.000Z");
    expect([await store.expire(makeCall().id, later), await store.expire(makeCall().id, later)]).toEqual([true, false]);
  });

  it("never expires a claimed Call", async () => {
    const store = memoryStore();
    await store.save(makeCall({ status: "claimed", expiresAt: "2020-01-01T00:00:00.000Z" }));
    expect(await store.expire(makeCall().id, now)).toBe(false);
  });

  it("lists open, uncredited and untold Calls as due, and nothing else", async () => {
    const store = memoryStore();
    const calls = [
      makeCall({ id: "sent" }),
      makeCall({ id: "pending", status: "pending" }),
      makeCall({ id: "expired", status: "expired" }),
      makeCall({ id: "credited", status: "expired", credit: { giftCardId: "g", issuedAt: "x", emailed: true } }),
      makeCall({ id: "untold", status: "claimed", claim }),
      makeCall({ id: "told", status: "claimed", claim: { ...claim, notified: true } }),
    ];
    for (const c of calls) await store.save(c);
    expect((await store.due()).map((c) => c.id).sort()).toEqual(["expired", "sent", "untold"]);
  });

  it("keeps the hash helper stable", () => {
    expect(hashToken("abc")).toBe(createHash("sha256").update("abc").digest("hex"));
  });
});
