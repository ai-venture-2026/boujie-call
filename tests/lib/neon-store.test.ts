import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { neon } from "@neondatabase/serverless";
import { newClaim, type Call, type Claim } from "@/lib/calls";
import { applyMigrations } from "@/lib/migrations";
import { neonStore } from "@/lib/neon-store";

// Only DATABASE_URL is read, so no other local setting leaks into the test.
const url = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")).DATABASE_URL : undefined;

const claim: Claim = { size: "M", address: { name: "Ana Cruz", line1: "12 Main St", line2: "", city: "Atlanta", state: "GA", zip: "30303" }, claimedAt: "2026-12-05T10:00:00.000Z", notified: false };
const made: string[] = [];

function sentCall(): Call {
  const id = randomUUID();
  made.push(id);
  return {
    id,
    tier: "The Signature Call",
    slug: "the-romper",
    colorway: "Rose",
    senderName: "Mia",
    senderEmail: "mia@example.com",
    recipientName: "Ana",
    recipientEmail: "ana@example.com",
    note: "Love you",
    tokenHash: newClaim().tokenHash,
    status: "sent",
    createdAt: "2026-12-05T09:00:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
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

  it("reads a saved Call back by its token hash with every field equal", async () => {
    const call = sentCall();
    await store.save(call);
    expect(await store.byTokenHash(call.tokenHash)).toEqual(call);
  });

  it("returns null for an unknown token hash", async () => {
    expect(await store.byTokenHash(newClaim().tokenHash)).toBeNull();
  });

  it("never returns a pending Call for an empty hash", async () => {
    const pending = { ...sentCall(), tokenHash: "", status: "pending" as const, expiresAt: "" };
    await store.save(pending);
    await store.save({ ...pending, id: sentCall().id });
    expect(await store.byTokenHash("")).toBeNull();
  });

  it("lets only one of two simultaneous claims win", async () => {
    const call = sentCall();
    await store.save(call);
    const results = await Promise.all([store.claim(call.tokenHash, claim), store.claim(call.tokenHash, { ...claim, size: "L" })]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const winner = results[0] ? "M" : "L";
    expect((await store.byTokenHash(call.tokenHash))?.claim?.size).toBe(winner);
  });

  it("refuses to claim a pending Call", async () => {
    const pending = { ...sentCall(), status: "pending" as const };
    await store.save(pending);
    expect(await store.claim(pending.tokenHash, claim)).toBe(false);
  });

  it("leaves a claimed Call unchanged on a second claim", async () => {
    const call = sentCall();
    await store.save(call);
    await store.claim(call.tokenHash, claim);
    await store.claim(call.tokenHash, { ...claim, size: "XL" });
    expect((await store.byTokenHash(call.tokenHash))?.claim).toEqual(claim);
  });

  it("marks a stored claim as notified", async () => {
    const call = sentCall();
    await store.save(call);
    await store.claim(call.tokenHash, claim);
    await store.markNotified(call.tokenHash);
    expect((await store.byTokenHash(call.tokenHash))?.claim?.notified).toBe(true);
  });
});
