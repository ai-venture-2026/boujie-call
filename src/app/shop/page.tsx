import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { ShopGrid, ShopGridLive } from "@/components/shop-grid";
import { GiftButton } from "@/components/gift-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { callsOpen } from "@/lib/content";
import { products } from "@/lib/products";
import { getCatalog, withLive } from "@/lib/shopify";
import { JsonLd } from "@/components/json-ld";
import { shopLd } from "@/lib/schema";

export const metadata: Metadata = {
  alternates: { canonical: "/shop" },
  title: "Shop Luxury Nightwear | Boujie Call",
  description: "The Slip Dress, The Boujie Set and The Romper: soft stretch nightwear in 76% nylon, 24% spandex, sizes S to XL. Free US shipping on $70 or more.",
};

export const revalidate = 60;

export default async function Shop() {
  const live = withLive(products, await getCatalog());
  return (
    <>
      <JsonLd data={shopLd(live)} />
      <SiteHeader />
      <main>
        <section data-nav="dark" className="grid bg-ribbon text-blush md:h-[60svh] md:min-h-[460px] md:grid-cols-[38fr_62fr]">
          <div className="relative h-[42svh] md:h-auto">
            <Image src="/images/banners/shop-mocha-romper-lace.webp" alt="The lace neckline of The Romper in Mocha" fill priority sizes="(min-width: 768px) 38vw, 100vw" style={{ objectPosition: "50% 22%" }} className="object-cover" />
          </div>
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <h1 className="text-[clamp(2.25rem,5vw,4.5rem)] leading-none tracking-[0.3em] uppercase">The collection</h1>
            <p className="mt-6 font-serif text-xl italic md:text-2xl">Treat yourself. Or let someone treat you.</p>
          </div>
        </section>
        <Suspense fallback={<ShopGrid products={live} />}>
          <ShopGridLive products={live} />
        </Suspense>
        <p className="-mt-6 pb-20 text-center md:-mt-10 md:pb-28">
          <GiftButton label={callsOpen() ? "Sending it as a gift? Place a Call" : "Send it as a gift"} className="cta" />
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
