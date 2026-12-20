import { faqLd, giftBoxesLd, productLd, shopLd, siteLd } from "@/lib/schema";
import { getHelp } from "@/lib/help";
import { getProduct, products, stockKey, type Product } from "@/lib/products";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- walking free-form JSON-LD in tests
type Node = Record<string, any>;
const graph = (ld: Node) => ld["@graph"] as Node[];
const slip = getProduct("the-slip-dress")!;
const group = (p: Product) => graph(productLd(p)).find((n) => n["@type"] === "ProductGroup")!;

describe("site-wide structured data", () => {
  const [org, site] = graph(siteLd());

  it("names the store, its socials and support email", () => {
    expect(org["@type"]).toBe("OnlineStore");
    expect(org.name).toBe("Boujie Call");
    expect(org.sameAs).toEqual(["https://www.tiktok.com/@boujiecall", "https://www.instagram.com/boujiecall"]);
    expect(org.contactPoint.email).toBe("Boujiecallsupport@gmail.com");
    expect(site["@type"]).toBe("WebSite");
  });

  it("never publishes an address", () => {
    expect(JSON.stringify(siteLd())).not.toMatch(/address"|streetAddress|PostalAddress/);
  });

  it("states the final-sale return policy", () => {
    expect(org.hasMerchantReturnPolicy.returnPolicyCategory).toBe("https://schema.org/MerchantReturnNotPermitted");
  });
});

describe("product structured data", () => {
  it("lists a variant for every colour and size on sale, with the page's price", () => {
    const g = group(slip);
    const forSale = slip.colorways.filter((c) => !c.comingSoon);
    expect(g.hasVariant).toHaveLength(forSale.length * slip.sizes.length);
    expect(g.hasVariant[0].offers.price).toBe("48.00");
    expect(g.hasVariant[0].offers.priceCurrency).toBe("USD");
    expect(g.material).toBe("76% nylon, 24% spandex");
  });

  it("marks a size out of stock only when Shopify says 0", () => {
    const c = slip.colorways[0].name;
    const live = { ...slip, stock: { [stockKey(c, "S")]: 0, [stockKey(c, "M")]: null } };
    const v = group(live).hasVariant;
    expect(v.find((x: Node) => x.color === c && x.size === "S").offers.availability).toBe("https://schema.org/OutOfStock");
    expect(v.find((x: Node) => x.color === c && x.size === "M").offers.availability).toBe("https://schema.org/InStock");
  });

  it("leaves announced colours out", () => {
    const announced = { ...slip, colorways: [...slip.colorways, { name: "Red", hex: "#f00", images: [], comingSoon: true }] };
    expect(group(announced).hasVariant.some((v: Node) => v.color === "Red")).toBe(false);
  });

  it("offers nothing for a piece Shopify does not sell yet", () => {
    expect(group({ ...slip, comingSoon: true }).hasVariant.every((v: Node) => !v.offers)).toBe(true);
  });

  it("charges $10 standard under $70 and $18 expedited, US only", () => {
    const [standard, expedited] = group(slip).hasVariant[0].offers.shippingDetails;
    expect(standard.shippingRate.value).toBe("10.00");
    expect(standard.deliveryTime.transitTime).toMatchObject({ minValue: 3, maxValue: 7 });
    expect(expedited.shippingRate.value).toBe("18.00");
    expect(standard.shippingDestination.addressCountry).toBe("US");
  });

  it("also says shipping is free on orders of $70 or more", () => {
    const rates = group(slip).hasVariant[0].offers.shippingDetails;
    const free = rates.find((r: Node) => r.shippingRate.value === "0.00");
    expect(free.shippingConditions.orderValue.minValue).toBe("70.00");
    expect(rates.find((r: Node) => r.shippingRate.value === "10.00").shippingConditions.orderValue.maxValue).toBe("69.99");
  });

  it("mentions the 7-day mistake rule in the return policy", () => {
    expect(group(slip).hasVariant[0].offers.hasMerchantReturnPolicy.description).toMatch(/within 7 days/);
  });

  it("adds a breadcrumb from the shop", () => {
    const crumbs = graph(productLd(slip)).find((n) => n["@type"] === "BreadcrumbList")!;
    expect(crumbs.itemListElement.map((i: Node) => i.name)).toEqual(["Shop", "The Slip Dress"]);
  });

  it("carries no ratings or reviews", () => {
    expect(JSON.stringify(productLd(slip))).not.toMatch(/Rating|Review/);
  });
});

describe("shop, gift box and FAQ structured data", () => {
  it("lists every piece on the shop", () => {
    expect((shopLd(products) as Node).itemListElement.map((i: Node) => i.name)).toEqual(products.map((p) => p.name));
  });

  it("prices the three gift boxes with standard shipping included", () => {
    const boxes = (giftBoxesLd() as Node).itemListElement.map((i: Node) => i.item);
    expect(boxes.map((b: Node) => [b.name, b.offers.price])).toEqual([
      ["The Mini Call", "75.00"],
      ["The Signature Call", "150.00"],
      ["The Boujie Experience", "250.00"],
    ]);
    expect(boxes[0].offers.shippingDetails).toHaveLength(1);
    expect(boxes[0].offers.shippingDetails[0].shippingRate.value).toBe("0.00");
  });

  it("turns every answered Help question into the FAQ", () => {
    const faq = faqLd(getHelp()) as Node;
    const answered = getHelp().topics.filter((t) => t.a);
    expect(faq.mainEntity.map((q: Node) => q.name)).toEqual(answered.map((t) => t.q));
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(answered[0].a);
  });
});
