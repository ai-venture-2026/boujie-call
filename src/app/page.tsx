import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ClosingBanner } from "@/components/closing-banner";
import { GiftButton } from "@/components/gift-button";
import { HeroCarousel } from "@/components/hero-carousel";
import { formatPrice, giftLabel, steps, tiers } from "@/lib/content";
import { Price } from "@/components/product-view";
import { AvailabilityPill } from "@/components/availability-pill";
import { CardPhoto } from "@/components/card-photo";
import { availability, getProduct, productHref, products, type Product } from "@/lib/products";
import { getCatalog, withLive } from "@/lib/shopify";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export const revalidate = 60;

const wrap = "mx-auto max-w-7xl px-6 md:px-12";
const romper = getProduct("the-romper");

const strip = [
  { src: "/images/gift-strip/ribbon.webp", box: "md:mt-28 md:aspect-[4/3] md:w-[20vw]" },
  { src: "/images/gift-strip/open-box.webp", box: "md:aspect-[3/4] md:w-[18vw]" },
  { src: "/images/gift-strip/card.webp", box: "md:mt-16 md:aspect-square md:w-[15vw]" },
  { src: "/images/gift-strip/unboxing.webp", box: "md:mt-6 md:aspect-[4/5] md:w-[24vw]" },
  { src: "/images/gift-strip/mist.webp", box: "max-md:col-span-2 max-md:aspect-[3/2] md:mt-32 md:aspect-[4/3] md:w-[20vw]" },
];

function PieceCard({ product }: { product: Product }) {
  const first = product.colorways[0];
  const status = product.comingSoon ? "Coming soon" : product.colorways.filter((c) => !c.comingSoon).every((c) => availability(product, c.name) === "Sold out") ? "Sold out" : null;
  return (
    <Link href={productHref(product.slug, first.name)} className="group block">
      <CardPhoto ghost={first.images[0]} alt={`${product.name} in ${first.name}`} model={first.gallery?.[0]?.src} sizes="(min-width: 1280px) 400px, (min-width: 640px) 30vw, 50vw" className="relative aspect-[4/5] overflow-hidden border-[0.5px] border-card-border bg-stone">
        <AvailabilityPill label={status} />
      </CardPhoto>
      <h3 className="mt-3 truncate text-xl font-medium md:mt-5 md:text-[26px]">{product.name}</h3>
      <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-4">
        {product.comingSoon ? <p className="font-sans text-base font-medium">Coming soon</p> : <Price product={product} compact />}
        {status === "Sold out" && <span className="sr-only">, sold out</span>}
        <span className="label text-muted">{product.colorways.length} colorways</span>
      </div>
    </Link>
  );
}

const whole = (cents: number) => formatPrice(cents).replace(/\.00$/, "");

export default async function Home() {
  const live = withLive(products, await getCatalog());
  // The prices come from the data, so this line cannot drift from the shop.
  const prices = live.map((p) => p.priceCents).filter((c): c is number => c != null);
  const pieceFrom = prices.length ? Math.min(...prices) : null;
  const boxPrices = tiers.map((t) => t.priceCents).filter((c): c is number => c != null);
  const boxFrom = boxPrices.length ? Math.min(...boxPrices) : null;
  return (
    <>
      <SiteHeader />
      <main>
        <HeroCarousel>
          <p className="label">LUXURY NIGHTWEAR GIFTS</p>
          <h1 id="hero-title" className="mt-4 text-[clamp(2.75rem,4vw,4.75rem)] leading-[1.02] max-md:text-[2.4rem] md:mt-6">
            The gift that makes them <em className="text-pink">feel</em> like the <em className="text-pink">moment.</em>
          </h1>
          <p className="mt-6 max-w-sm text-base leading-relaxed md:text-lg">Luxury nightwear gift sets. Curated. Personalized. Unforgettable.</p>
          <Link href="/shop" className="cta cta-primary mt-10">
            Shop the collection
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed opacity-80">{pieceFrom != null && `Pieces from ${whole(pieceFrom)}. `}{boxFrom != null && `Gift boxes from ${whole(boxFrom)}. `}Free US shipping on $70 or more.</p>
        </HeroCarousel>

        <section id="detail" className="grid md:h-[calc(100svh-5rem)] md:min-h-[600px] md:grid-cols-2">
          <div className="flex flex-col items-center justify-center bg-stone px-6 py-12 max-md:order-2 md:px-12">
            <div className="relative hidden aspect-[3/4] w-full max-w-sm md:block md:aspect-auto md:min-h-0 md:flex-1">
              <Image src="/images/products/the-romper-mocha.webp" alt="The Romper in Mocha" fill sizes="(min-width: 768px) 30vw, 80vw" className="object-contain" />
            </div>
            <div className="w-full max-w-sm rise md:mt-8">
              <p className="label">The Romper · Mocha</p>
              <p className="mt-4 text-base leading-relaxed text-muted">{romper?.description}</p>
              <Link href={productHref("the-romper", "Mocha")} className="cta mt-8">
                Discover the piece
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/5] max-md:order-1 md:aspect-auto">
            <Image src="/images/details/brown-romper-hip.webp" alt="A close-up of the brown lace hem of The Romper in Mocha at the hip" fill sizes="(min-width: 768px) 50vw, 190vw" style={{ objectPosition: "42% 40%" }} className="object-cover" />
          </div>
        </section>

        <section id="how" data-nav="dark" className="overflow-hidden bg-ribbon py-18 text-blush md:py-section">
          <h2 className={`${wrap} text-center text-[2rem] leading-[1.05] md:text-[clamp(2.25rem,5vw,4.75rem)] md:uppercase rise`}>
            Someone places a call.
            <br />
            They <em className="text-pink normal-case">receive</em> a moment.
          </h2>
          <div data-strip className="mt-14 grid grid-cols-2 gap-3 px-6 md:mt-20 md:flex md:items-start md:justify-center md:gap-6 md:px-0">
            {strip.map((s) => (
              <div key={s.src} className={`relative aspect-[4/5] shrink-0 overflow-hidden ${s.box}`}>
                <Image src={s.src} alt="" fill sizes="(min-width: 768px) 24vw, 90vw" className="object-cover" />
              </div>
            ))}
          </div>
          <ol aria-label="How it works" className={`${wrap} mt-16 grid gap-10 md:mt-24 text-center md:grid-cols-3 md:gap-16`}>
            {steps.map((step) => (
              <li key={step.title} className="rise">
                <h3 className="text-[26px] font-medium">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-base leading-relaxed text-blush/80">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex justify-center px-6 md:mt-20">
            <GiftButton label={giftLabel()} className="cta" />
          </div>
        </section>

        <section aria-labelledby="pieces-title" className="bg-cream py-18 md:py-section">
          <div className={wrap}>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-8">
              <div className="rise">
                <h2 id="pieces-title" className="text-[clamp(2.25rem,4.4vw,4.25rem)] leading-[1.04]">
                  The <em className="text-rose">pieces</em>
                </h2>
                <p className="mt-4 max-w-sm text-base leading-relaxed text-muted">Made to be gifted. Sizes S to XL.</p>
              </div>
              <Link href="/shop" className="link label inline-flex min-h-11 items-center self-start text-ink md:self-auto">
                <span>
                  View all pieces <span aria-hidden="true">→</span>
                </span>
              </Link>
            </div>
            <ul aria-label="Pieces" className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 sm:gap-x-6 md:mt-12 md:gap-y-12">
              {["the-slip-dress", "the-romper", "the-boujie-set"].map((slug) => {
                const product = live.find((p) => p.slug === slug);
                return product && (
                  <li key={slug} className="rise max-sm:last:odd:col-span-2 max-sm:last:odd:w-[calc(50%-0.375rem)] max-sm:last:odd:justify-self-center">
                    <PieceCard product={product} />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <ClosingBanner
          id="closing"
          tone="light"
          photo="/images/banners/blue-romper-banner.webp"
          alt="A woman in The Romper in Powder Blue sits on a stone block"
          focus="80% 0%"
          title={
            <>
              Be first to receive a Boujie <em className="text-rose-deep">Call.</em>
            </>
          }
          line="The pieces are here. Find the one that feels like you."
        >
          <Link href="/shop" className="cta">
            Shop the collection
          </Link>
        </ClosingBanner>
      </main>
      <SiteFooter />
    </>
  );
}
