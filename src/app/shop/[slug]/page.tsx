import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Price, ProductView } from "@/components/product-view";
import { getProduct, products } from "@/lib/products";
import { getCatalog, withLive } from "@/lib/shopify";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return product ? { title: `${product.name} | Boujie Call`, description: product.description, alternates: { canonical: `/shop/${product.slug}` } } : {};
}

export const revalidate = 60;

export default async function ProductPage({ params }: Props) {
  const slug = (await params).slug;
  if (!getProduct(slug)) notFound();
  const product = withLive(products, await getCatalog()).find((p) => p.slug === slug)!;

  return (
    <>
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
              (product.fabric || product.care) && (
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
                </dl>
              )
            }
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
