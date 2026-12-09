import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { neon } from "@neondatabase/serverless";
import { hashToken, type Call, type Claim } from "@/lib/calls";
import { applyMigrations } from "@/lib/migrations";
import { neonStore } from "@/lib/neon-store";

// Only DATABASE_URL is read, so no other local setting leaks into the test.
const url = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")).DATABASE_URL : undefined;

const claim: Claim = { sizes: ["M", "L"], address: { name: "Ana Cruz", line1: "12 Main St", line2: "", city: "Atlanta", state: "GA", zip: "30303" }, claimedAt: "2026-12-05T10:00:00.000Z", notified: false };
const made: string[] = [];
const now = new Date("2026-12-09T00:00:00.000Z");
const newHash = () => hashToken(randomUUID());

function sentCall(change: Partial<Call> = {}): Call {
  const id = randomUUID();
  made.push(id);
  return {
    id,
    tier: "The Signature Call",
    pieces: [
      { slug: "the-romper", colorway: "Rose" },
      { slug: "the-slip-dress", colorway: "After Dark" },
    ],
    senderName: "Mia",
    senderEmail: "mia@example.com",
    recipientName: "Ana",
    recipientEmail: "ana@example.com",
    recipientPhone: "+14045550123",
    note: "Love you",
    tokenHash: newHash(),
    status: "sent",
    createdAt: "2026-12-05T09:00:00.000Z",
    sentAt: "2026-12-05T09:05:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
    deliveredAt: "2026-12-05T09:05:01.000Z",
    remindedAt: "",
    nudgedAt: "",
    orderId: "#1001",
    paidCents: 15000,
    ...change,
  };
}

describe.skipIf(!url)("neonStore", () => {
  const store = neonStore(url!);

  beforeAll(() => applyMigrations(url!));
  afterAll(async () => {
    await neon(url!).query("delete from calls where id = any($1::uuid[])", [made]);
  });

  it("runs the migrations a second time without error", async () => {
    await expect(applyMigrations(url!)).resolves.toBeUndefined();
  });

  it("reads a saved Call back by id and by token hash with every field equal", async () => {
    const call = sentCall({ claim, credit: { giftCardId: "gid://shopify/GiftCard/1", issuedAt: "2027-03-01T00:00:00.000Z", emailed: false } });
    await store.save(call);
    expect([await store.byId(call.id), await store.byTokenHash(call.tokenHash)]).toEqual([call, call]);
  });

  it("returns null for an unknown token hash or id", async () => {
    expect([await store.byTokenHash(newHash()), await store.byId(randomUUID()), await store.byId("not-a-uuid")]).toEqual([null, null, null]);
  });

  it("never returns a pending Call for an empty hash", async () => {
    await store.save(sentCall({ tokenHash: "", status: "pending", sentAt: "", expiresAt: "" }));
    await store.save(sentCall({ tokenHash: "", status: "pending", sentAt: "", expiresAt: "" }));
    expect(await store.byTokenHash("")).toBeNull();
  });

  it("marks a pending Call sent once, even when two webhooks arrive together", async () => {
    const call = sentCall({ tokenHash: "", status: "pending", sentAt: "", expiresAt: "", orderId: "", paidCents: 0 });
    await store.save(call);
    const paid = { tokenHash: newHash(), sentAt: "2026-12-09T00:00:00.000Z", expiresAt: "2027-03-09T00:00:00.000Z", orderId: "#1042", paidCents: 15000 };
    const results = await Promise.all([store.markSent(call.id, paid), store.markSent(call.id, { ...paid, tokenHash: newHash() })]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await store.byId(call.id)).toMatchObject({ status: "sent", orderId: "#1042", paidCents: 15000, expiresAt: "2027-03-09T00:00:00.000Z" });
  });

  it("lets only one of two simultaneous claims win", async () => {
    const call = sentCall();
    await store.save(call);
    const results = await Promise.all([store.claim(call.tokenHash, claim, now), store.claim(call.tokenHash, { ...claim, sizes: ["S", "S"] }, now)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await store.byTokenHash(call.tokenHash))?.claim?.sizes).toEqual(results[0] ? ["M", "L"] : ["S", "S"]);
  });

  it("refuses to claim a pending or expired Call", async () => {
    const pending = sentCall({ status: "pending" });
    const late = sentCall({ expiresAt: "2026-12-08T23:59:59.000Z" });
    await store.save(pending);
    await store.save(late);
    expect([await store.claim(pending.tokenHash, claim, now), await store.claim(late.tokenHash, claim, now)]).toEqual([false, false]);
  });

  it("expires a Call only after its expiry, and never a claimed one", async () => {
    const open = sentCall({ expiresAt: "2026-12-10T00:00:00.000Z" });
    const late = sentCall({ expiresAt: "2026-12-08T00:00:00.000Z" });
    const taken = sentCall({ expiresAt: "2026-12-08T00:00:00.000Z", status: "claimed", claim });
    for (const c of [open, late, taken]) await store.save(c);
    expect([await store.expire(open.id, now), await store.expire(late.id, now), await store.expire(late.id, now), await store.expire(taken.id, now)]).toEqual([false, true, false, false]);
  });

  it("records progress without touching anything else", async () => {
    const call = sentCall({ status: "claimed", claim });
    await store.save(call);
    await store.update(call.id, { remindedAt: "2026-12-07T09:05:00.000Z", claim: { ...claim, notified: true, orderId: "#1050" } });
    expect(await store.byId(call.id)).toEqual({ ...call, remindedAt: "2026-12-07T09:05:00.000Z", claim: { ...claim, notified: true, orderId: "#1050" } });
  });

  it("lists the gifts the daily job has work for", async () => {
    const open = sentCall();
    const pending = sentCall({ status: "pending" });
    const credited = sentCall({ status: "expired", credit: { giftCardId: "g", issuedAt: "x", emailed: true } });
    const untold = sentCall({ status: "claimed", claim });
    for (const c of [open, pending, credited, untold]) await store.save(c);
    const due = (await store.due()).map((c) => c.id);
    expect([due.includes(open.id), due.includes(pending.id), due.includes(credited.id), due.includes(untold.id)]).toEqual([true, false, false, true]);
  });
});
