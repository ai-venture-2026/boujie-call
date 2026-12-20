// Structured data (schema.org JSON-LD) for search engines and AI answer tools (SEO audit, 2026-12-09).
// Every fact comes from the same data the pages show, so the markup never says something the page does not.
// Never add the LLC address, and no ratings or reviews until real ones exist.
import { PAGE_UPDATED, SITE_URL, socials, tiers } from "./content";
import { getHelp, type HelpContent } from "./help";
import { colorwaySlug, productHref, stockKey, type Product } from "./products";

type Ld = Record<string, unknown>;

const url = (path: string) => new URL(path, SITE_URL).href;
const ORG = `${url("/")}#org`;
const SITE = `${url("/")}#site`;
const FREE_SHIPPING_CENTS = 7000;
const dollars = (cents: number) => (cents / 100).toFixed(2);

// Final sale: intimates cannot be returned (owner's refunds policy, Nov 28, 2026).
const returnPolicy: Ld = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "US",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  merchantReturnLink: url("/refunds"),
  // The 7-day mistake rule cannot be expressed in the category, so the description carries it.
  description: "All orders are final. If we sent the wrong piece, size or color, or a piece arrived damaged or defective, contact us within 7 days of delivery and we will make it right.",
};

const days = (min: number, max: number): Ld => ({ "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" });

// US only. Standard $10 (3 to 7 business days), free on $70 or more; expedited $18 (1 to 3); processing 1 business day.
// The $70 is a bag total, so a piece under $70 is described both ways: $10 for an order under $70, free from $70.
function shipping(priceCents: number, standardIncluded = false): Ld[] {
  const rate = (cents: number, transit: Ld, name: string, orderValue?: Ld): Ld => ({
    "@type": "OfferShippingDetails",
    shippingLabel: name,
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "US" },
    shippingRate: { "@type": "MonetaryAmount", value: dollars(cents), currency: "USD" },
    ...(orderValue && { shippingConditions: { "@type": "ShippingConditions", orderValue } }),
    deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: days(0, 1), transitTime: transit },
  });
  const money = (bound: "minValue" | "maxValue", cents: number): Ld => ({ "@type": "MonetaryAmount", [bound]: dollars(cents), currency: "USD" });
  if (standardIncluded || priceCents >= FREE_SHIPPING_CENTS) {
    const free = rate(0, days(3, 7), "Standard");
    return standardIncluded ? [free] : [free, rate(1800, days(1, 3), "Expedited")];
  }
  return [
    rate(1000, days(3, 7), "Standard", money("maxValue", FREE_SHIPPING_CENTS - 1)),
    rate(1800, days(1, 3), "Expedited"),
    rate(0, days(3, 7), "Standard, free on orders of $70 or more", money("minValue", FREE_SHIPPING_CENTS)),
  ];
}

export function siteLd(): Ld {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": ORG,
        name: "Boujie Call",
        url: url("/"),
        logo: url("/icon.png"),
        description: "Luxury nightwear and gift boxes for women, shipped within the United States.",
        sameAs: socials.map((s) => s.url),
        ...(getHelp().contactEmail && { contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: getHelp().contactEmail, areaServed: "US" } }),
        hasMerchantReturnPolicy: returnPolicy,
      },
      { "@type": "WebSite", "@id": SITE, name: "Boujie Call", url: url("/"), publisher: { "@id": ORG }, inLanguage: "en-US" },
    ],
  };
}

// One product page: a group with a variant per colour and size. Announced colours are left out; a piece
// Shopify does not sell yet carries no offers. Stock 0 is out of stock; any other count, or none, is in stock.
export function productLd(product: Product): Ld {
  const colours = product.colorways.filter((c) => !c.comingSoon);
  const variants = colours.flatMap((c) =>
    product.sizes.map((size) => ({
      "@type": "Product",
      "@id": `${url(`/shop/${product.slug}`)}#${colorwaySlug(c.name)}-${size.toLowerCase()}`,
      name: `${product.name}, ${c.name}, ${size}`,
      sku: `${product.slug}-${colorwaySlug(c.name)}-${size.toLowerCase()}`,
      color: c.name,
      size,
      ...(c.images[0] && { image: url(c.images[0]) }),
      ...(!product.comingSoon && {
        offers: {
          "@type": "Offer",
          url: url(productHref(product.slug, c.name)),
          price: dollars(product.priceCents),
          priceCurrency: "USD",
          availability: product.stock?.[stockKey(c.name, size)] === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          shippingDetails: shipping(product.priceCents),
          hasMerchantReturnPolicy: returnPolicy,
        },
      }),
    })),
  );
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProductGroup",
        "@id": `${url(`/shop/${product.slug}`)}#product`,
        name: product.name,
        description: product.description,
        url: url(`/shop/${product.slug}`),
        productGroupID: product.slug,
        brand: { "@type": "Brand", name: "Boujie Call" },
        ...(product.fabric && { material: product.fabric }),
        ...(colours[0]?.images[0] && { image: colours.flatMap((c) => c.images.slice(0, 1)).map(url) }),
        audience: { "@type": "PeopleAudience", suggestedGender: "female" },
        variesBy: ["https://schema.org/color", "https://schema.org/size"],
        hasVariant: variants,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Shop", item: url("/shop") },
          { "@type": "ListItem", position: 2, name: product.name, item: url(`/shop/${product.slug}`) },
        ],
      },
    ],
  };
}

export function shopLd(list: Product[]): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "The collection",
    itemListElement: list.map((p, i) => {
      const photo = p.colorways.find((c) => !c.comingSoon && c.images[0])?.images[0];
      return { "@type": "ListItem", position: i + 1, name: p.name, url: url(`/shop/${p.slug}`), ...(photo && { image: url(photo) }) };
    }),
  };
}

// The gift boxes: standard shipping is included in their price. A box with no price yet gets no offer.
export function giftBoxesLd(): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Boujie Call gift boxes",
    itemListElement: tiers.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        "@id": `${url("/gifts")}#${t.handle}`,
        name: t.name,
        description: `${t.contents} In our blush box with black satin ribbon and your personal note.`,
        image: url(t.photo),
        brand: { "@type": "Brand", name: "Boujie Call" },
        ...(t.priceCents !== null && {
          offers: {
            "@type": "Offer",
            url: url("/gifts"),
            price: dollars(t.priceCents),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            shippingDetails: shipping(t.priceCents, true),
            hasMerchantReturnPolicy: returnPolicy,
          },
        }),
      },
    })),
  };
}

export function faqLd(help: HelpContent): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    dateModified: PAGE_UPDATED["/help"],
    mainEntity: help.topics
      .filter((t) => t.a)
      .map((t) => ({ "@type": "Question", name: t.q, acceptedAnswer: { "@type": "Answer", text: t.a } })),
  };
}
