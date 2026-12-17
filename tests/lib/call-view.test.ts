import { products } from "@/lib/products";
import { linkFor, memoryStore, type CallStore } from "@/lib/calls";
import { callView } from "@/lib/call-view";
import * as storeModule from "@/lib/call-store";
import * as shopifyModule from "@/lib/shopify";
import { makeCall } from "../fixtures/call";

vi.stubEnv("CALL_LINK_SECRET", "test-secret");
const { token, tokenHash } = linkFor("c1")!;
const call = makeCall({ id: "c1", tokenHash, tier: "The Signature Call", pieces: [{ slug: "the-romper" }, { slug: "the-slip-dress" }] });

let store: CallStore;
beforeEach(async () => {
  store = memoryStore();
  await store.save(call);
  vi.spyOn(storeModule, "getCallStore").mockReturnValue(store);
  vi.spyOn(shopifyModule, "getCatalog").mockResolvedValue({ "the-romper": { priceCents: 4800, stock: { "Rose/S": 0, "Rose/M": 2 } }, "the-slip-dress": { priceCents: 4800, stock: {} } });
  vi.stubEnv("OWNER_EMAIL", "owner@boujiecall.com");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv("CALL_LINK_SECRET", "test-secret");
});

describe("callView", () => {
  it("opens a sent gift with each piece the sender chose", async () => {
    expect(await callView(token)).toMatchObject({ state: "open", senderName: "Mia", pieces: [{ piece: "The Romper" }, { piece: "The Slip Dress" }] });
  });

  it("offers the receiver every colour of each piece, each with its photo", async () => {
    const view = await callView(token);
    const romper = view.state === "open" ? view.pieces[0] : undefined;
    expect(romper?.colours.map((c) => c.name)).toEqual(["Powder Blue", "Mocha", "After Dark", "Rose"]);
    expect(romper?.colours.find((c) => c.name === "Rose")?.photo).toBe("/images/products/studio/the-romper-rose-front.webp");
  });

  it("leaves a colour still to come out of the choices", async () => {
    const romper = products.find((p) => p.slug === "the-romper")!;
    const red = { name: "Red", hex: "#9f1d35", images: [], comingSoon: true };
    romper.colorways.push(red);
    try {
      const view = await callView(token);
      expect(view.state === "open" && view.pieces[0].colours.map((c) => c.name)).not.toContain("Red");
    } finally {
      romper.colorways.splice(romper.colorways.indexOf(red), 1);
    }
  });

  it("lists sizes Shopify reports sold out, per colour", async () => {
    const view = await callView(token);
    const romper = view.state === "open" ? view.pieces[0] : undefined;
    expect(romper?.colours.find((c) => c.name === "Rose")?.soldOut).toEqual(["S"]);
    expect(romper?.colours.find((c) => c.name === "Mocha")?.soldOut).toEqual([]);
  });

  it.each([
    ["The Mini Call", []],
    ["The Signature Call", ["Slippers"]],
    ["The Boujie Experience", ["Robe", "Slippers"]],
  ])("offers the sizes %s needs", async (tier, names) => {
    await store.save({ ...call, tier });
    const view = await callView(token);
    expect(view.state === "open" && view.extras.map((e) => e.name)).toEqual(names);
  });

  it("keeps the receiver's contact details, the tier and the price out of the view", async () => {
    const view = JSON.stringify(await callView(token));
    for (const secret of ["ana@example.com", "+1404", "Signature", "7500"]) expect(view).not.toContain(secret);
  });

  it.each([
    ["claimed", { status: "claimed" as const }],
    ["expired", { expiresAt: "2020-01-01T00:00:00.000Z" }],
  ])("marks a %s gift", async (state, change) => {
    await store.save({ ...call, ...change });
    expect(await callView(token)).toEqual({ state });
  });

  it("treats an unpaid gift as missing", async () => {
    await store.save({ ...call, status: "pending" });
    expect(await callView(token)).toEqual({ state: "missing" });
  });

  it("treats a malformed or unknown link as missing", async () => {
    expect([await callView("nope"), await callView(linkFor("c2")!.token)]).toEqual([{ state: "missing" }, { state: "missing" }]);
  });

  it("stays closed without a connected store", async () => {
    vi.spyOn(storeModule, "getCallStore").mockReturnValue(null);
    expect(await callView(token)).toEqual({ state: "closed" });
  });
});
