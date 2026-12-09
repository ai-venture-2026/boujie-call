import { formatPrice } from "@/lib/content";

describe("formatPrice", () => {
  it("formats cents as US dollars", () => {
    expect(formatPrice(4000)).toBe("$40.00");
  });

  it("shows a placeholder while the price is unset", () => {
    expect(formatPrice(null)).toBe("Price to come");
  });

  it("rejects a negative amount", () => {
    expect(() => formatPrice(-1)).toThrow(RangeError);
  });
});

describe("siteUrl", () => {
  it("falls back to boujiecall.com with no deployment variables", async () => {
    const { siteUrl } = await import("@/lib/content");
    expect(siteUrl({})).toBe("https://boujiecall.com");
  });

  it("uses the Vercel production address when the domain is not pointed yet", async () => {
    const { siteUrl } = await import("@/lib/content");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "boujie-call.vercel.app" })).toBe("https://boujie-call.vercel.app");
  });

  it("lets an explicit site address win over Vercel's", async () => {
    const { siteUrl } = await import("@/lib/content");
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://boujiecall.com", VERCEL_PROJECT_PRODUCTION_URL: "boujie-call.vercel.app" })).toBe("https://boujiecall.com");
  });
});

describe("holidayLine", () => {
  const at = (iso: string) => new Date(iso);
  const full = "10 Days of Christmas, Dec 10 to 19. Order by Dec 14 for Christmas delivery, or by Dec 18 with expedited shipping.";
  const expedited = "Still time for Christmas: choose expedited shipping by noon ET, Dec 18.";
  const closing = "10 Days of Christmas ends Dec 19. Christmas delivery has closed.";

  it("gives both order-by dates until noon Eastern on Dec 14", async () => {
    const { holidayLine } = await import("@/lib/content");
    expect(holidayLine(at("2026-12-04T15:00:00Z"))).toBe(full);
    expect(holidayLine(at("2026-12-14T16:59:59Z"))).toBe(full);
  });

  it("switches to expedited only from noon Eastern on Dec 14", async () => {
    const { holidayLine } = await import("@/lib/content");
    expect(holidayLine(at("2026-12-14T17:00:00Z"))).toBe(expedited);
    expect(holidayLine(at("2026-12-18T16:59:59Z"))).toBe(expedited);
  });

  it("closes Christmas delivery from noon Eastern on Dec 18 through Dec 19", async () => {
    const { holidayLine } = await import("@/lib/content");
    expect(holidayLine(at("2026-12-18T17:00:00Z"))).toBe(closing);
    expect(holidayLine(at("2026-12-20T04:59:59Z"))).toBe(closing);
  });

  it("shows nothing from Dec 20 Eastern", async () => {
    const { holidayLine } = await import("@/lib/content");
    expect(holidayLine(at("2026-12-20T05:00:00Z"))).toBeNull();
    expect(holidayLine(at("2027-01-05T12:00:00Z"))).toBeNull();
  });
});

describe("holidayLines", () => {
  it("pairs each season line with a shorter phone line", async () => {
    const { holidayLines } = await import("@/lib/content");
    expect(holidayLines(new Date("2026-12-10T15:00:00Z"))?.short).toBe("Order by Dec 14 for Christmas delivery, or Dec 18 with expedited shipping.");
    expect(holidayLines(new Date("2026-12-15T15:00:00Z"))?.short).toBe("Still time for Christmas: expedited shipping by noon ET, Dec 18.");
    expect(holidayLines(new Date("2026-12-19T15:00:00Z"))?.short).toBe("Christmas delivery has closed. 10 Days of Christmas ends Dec 19.");
    expect(holidayLines(new Date("2026-12-20T15:00:00Z"))).toBeNull();
  });
});
