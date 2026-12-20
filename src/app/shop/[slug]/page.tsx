import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Price, ProductView } from "@/components/product-view";
import { getProduct, products } from "@/lib/products";
import { getCatalog, withLive } from "@/lib/shopify";
import { JsonLd } from "@/components/json-ld";
import { productLd } from "@/lib/schema";
import { formatPrice, pageUpdated, updatedLabel } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  const title = `${product.name} | Boujie Call`;
  const description = metaDescription(product);
  const shown = product.colorways.find((c) => !c.comingSoon && c.images[0]);
  // A shared product link shows the piece itself, not the site-wide gift box image.
  const images = shown ? [{ url: shown.images[0], alt: `${product.name} in ${shown.name}` }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/shop/${product.slug}` },
    openGraph: { title, description, url: `/shop/${product.slug}`, ...(images && { images }) },
    twitter: { title, description, ...(images && { images }) },
  };
}

// Search and AI tools quote the description, so it states the facts: price, fabric, sizes, colours.
// Google cuts it off near 160 characters, so the product's own line is added only when everything fits.
function metaDescription(product: NonNullable<ReturnType<typeof getProduct>>): string {
  const colours = product.colorways.filter((c) => !c.comingSoon).map((c) => c.name);
  const facts = [`${formatPrice(product.priceCents)}`, product.fabric, `sizes ${product.sizes[0]} to ${product.sizes.at(-1)}`, colours.length ? `in ${colours.join(", ")}` : null].filter(Boolean).join(", ");
  const short = `${product.name}: ${facts}. Ships in the US.`;
  const full = `${product.description} ${short}`;
  // Longest version that still fits, so the snippet uses the space Google gives it.
  const options = [full, `${short} Free shipping on $70 or more.`, short].filter((d) => d.length <= 160);
  return options[0] ?? short;
}

export const revalidate = 60;

export default async function ProductPage({ params }: Props) {
  const slug = (await params).slug;
  if (!getProduct(slug)) notFound();
  const product = withLive(products, await getCatalog()).find((p) => p.slug === slug)!;

  return (
    <>
      <JsonLd data={productLd(product)} />
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-6 pt-10 pb-28 md:px-12 md:pt-8 short:pt-6">
        <BackLink href="/shop" className="cta group gap-3 px-6">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1" className="transition-transform group-hover:-translate-x-1">
            <path d="M15 9H3M8 4L3 9l5 5" />
          </svg>
          Back to the shop
        </BackLink>
        <div className="mt-8 md:mt-6">
          <ProductView
            product={product}
            intro={
              <>
                <h1 className="text-[clamp(36px,3.2vw,52px)]">{product.name}</h1>
                <Price product={product} className="mt-3" />
                <p className="mt-4 max-w-md leading-relaxed text-muted md:text-[clamp(15px,1.1vw,17px)]">{product.description}</p>
              </>
            }
            details={
              <>
                <dl className="mt-10 grid max-w-md grid-cols-[6rem_1fr] gap-y-3 border-t-[0.5px] border-card-border pt-6 text-base">
                  {product.fabric && (
                    <>
                      <dt>Fabric</dt>
                      <dd className="text-muted">{product.fabric}</dd>
                    </>
                  )}
                  {product.care && (
                    <>
                      <dt>Care</dt>
                      <dd className="text-muted">{product.care}</dd>
                    </>
                  )}
                  <dt>Fit</dt>
                  <dd className="text-muted">The fabric stretches, so each size fits a body a little larger than its numbers. See the Size guide.</dd>
                  <dt>Shipping</dt>
                  <dd className="text-muted">US only. Standard $10, free on $70 or more, in 3 to 7 business days. Expedited $18, in 1 to 3.</dd>
                  <dt>Returns</dt>
                  <dd className="text-muted">
                    All orders are final. If we sent the wrong piece or it arrived damaged, email us within 7 days. See our{" "}
                    <Link href="/refunds" className="link">
                      refunds policy
                    </Link>
                    .
                  </dd>
                </dl>
                <p className="mt-6 max-w-md text-base text-muted">
                  Sending this as a gift?{" "}
                  <Link href="/gifts" className="link">
                    See our gift boxes
                  </Link>
                  .
                </p>
                <p className="label mt-6 text-muted">Last updated {updatedLabel(pageUpdated(`/shop/${product.slug}`))}</p>
              </>
            }
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
