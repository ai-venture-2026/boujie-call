import type { Metadata } from "next";
import Image from "next/image";
import { ClosingBanner } from "@/components/closing-banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { GiftButton } from "@/components/gift-button";
import { JsonLd } from "@/components/json-ld";
import { giftBoxesLd } from "@/lib/schema";
import { boxContents, callsOpen, formatPrice, giftLabel, giftWays, tiers } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/gifts" },
  title: "Luxury Nightwear Gift Boxes | Boujie Call",
  description: "Luxury nightwear gift boxes with your personal note: The Mini Call $75, The Signature Call $150, The Boujie Experience $250. Standard US shipping included.",
};

const wrap = "mx-auto max-w-7xl px-6 md:px-12";

export default function Gifts() {
  return (
    <>
      <JsonLd data={giftBoxesLd()} />
      <SiteHeader />
      <main>
        <section data-nav="dark" className="relative flex flex-col bg-ribbon text-blush md:grid md:h-[calc(100svh_-_7rem_-_var(--holiday-bar,0px))] md:min-h-[600px] md:grid-cols-2 lg:grid-cols-[38fr_62fr]">
          <div className="relative h-[calc(100svh_-_6.75rem_-_var(--holiday-bar,0px))] min-h-[560px] md:order-2 md:h-auto md:min-h-0">
            <Image src="/images/send-a-call/hero-rose-slip.webp" alt="A woman in a pale pink slip with lace trim leans on a soft pink wall, arms raised" fill priority sizes="(min-width: 768px) 62vw, 130vw" style={{ objectPosition: "70% 25%" }} className="object-cover" />
          </div>
          <div className="flex flex-col items-start justify-center px-6 py-14 md:order-1 max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-ribbon)_90%,transparent),color-mix(in_srgb,var(--color-ribbon)_75%,transparent)_calc(100%-10rem),transparent)] max-md:pt-40 max-md:pb-10 md:px-12 lg:pl-[max(3rem,calc((100vw-80rem)/2+3rem))]">
            <p className="label">Gift boxes</p>
            <h1 className="mt-6 text-[clamp(2.75rem,4vw,4.75rem)] leading-[1.02]">
              Place your Boujie <em className="text-pink">Call.</em>
            </h1>
            <p className="mt-6 max-w-sm text-base leading-relaxed md:text-lg">The gift experience that lets you say everything without saying a word.</p>
            <GiftButton label={giftLabel()} className="cta cta-primary mt-8 md:mt-10" />
          </div>
        </section>

        <section className="bg-cream py-14 md:py-section">
          <div className={wrap}>
            <h2 className="max-w-2xl text-[clamp(2.25rem,4.4vw,4.25rem)] leading-[1.04] rise">
              Two ways to send. One <em className="text-rose">unforgettable</em> moment.
            </h2>
            <div className="mt-10 grid grid-cols-1 border-t-[0.5px] border-card-border md:mt-16 md:grid-cols-2 md:divide-x-[0.5px] md:divide-card-border">
              {giftWays.map((g) => {
                const soon = g.way === "call" && !callsOpen();
                return (
                  <div key={g.way} data-way={g.way} className="flex flex-col border-b-[0.5px] border-card-border py-8 rise md:border-b-0 md:py-12 md:first:pr-12 md:last:pl-12">
                    <p className="label text-rose">{soon ? "Coming soon" : g.way === "box" ? "You choose" : "They choose"}</p>
                    <h3 id={`way-${g.way}`} className="mt-4 text-[clamp(2rem,3vw,2.75rem)] leading-[1.05]">
                      {g.name}
                    </h3>
                    <p className="mt-2 font-serif text-xl italic">{g.line}</p>
                    <ol aria-label={`How ${g.name} works`} className="mt-8 grid gap-5">
                      {g.steps.map((step, i) => (
                        <li key={step.title} className="grid grid-cols-[2.5rem_1fr]">
                          <span className="label pt-1 text-rose">{String(i + 1).padStart(2, "0")}</span>
                          <span>
                            <span className="block text-[20px] font-medium">{step.title}</span>
                            <span className="mt-1 block text-base leading-relaxed text-muted">{step.body}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-8 md:mt-auto md:pt-10">
                      {soon ? (
                        <button type="button" disabled className="cta cursor-not-allowed opacity-40">
                          Opens soon
                        </button>
                      ) : (
                        <GiftButton label={g.name} way={g.way} className="cta" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="grid md:grid-cols-2">
          <div className="relative hidden md:block md:min-h-[60svh]">
            <Image src="/images/details/brown-romper-lace.webp" alt="A close-up of the brown lace neckline of The Romper in Mocha" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="bg-blush px-6 py-17 md:px-16 md:py-34">
            <h2 className="text-[clamp(2.25rem,3.8vw,3.75rem)] leading-[1.04] rise">
              Inside a Boujie <em className="text-rose-deep">Call</em>
            </h2>
            <ul aria-label="Inside a Boujie Call" className="mt-12 border-t-[0.5px] border-card-border">
              {boxContents.map((item) => (
                <li key={item.name} className="grid gap-1 border-b-[0.5px] border-card-border py-4 sm:grid-cols-[11rem_1fr] sm:gap-6 md:py-6">
                  <span className="font-serif text-[22px] font-medium">{item.name}</span>
                  <span className="text-base leading-relaxed text-muted">{item.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-cream py-19 md:py-section-lg">
          <div className={wrap}>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <h2 className="text-[clamp(2.25rem,4.4vw,4.25rem)] leading-[1.04] rise">
                Three tiers. One <em className="text-rose">vibe.</em>
              </h2>
              <p className="label max-w-xs text-muted md:text-right">Standard shipping included.</p>
            </div>
            <div className="mt-10 grid border-t-[0.5px] border-card-border md:mt-16 lg:grid-cols-3 lg:divide-x-[0.5px] lg:divide-card-border">
              {tiers.map((tier) => (
                <article key={tier.name} className="relative flex flex-col border-b-[0.5px] border-card-border py-6 rise md:py-10 lg:border-b-0 lg:px-6 lg:py-14 lg:first:pr-12 lg:first:pl-0 lg:last:pr-0 lg:last:pl-12">
                  <div className="relative mb-6 aspect-[3/4] w-full max-w-md overflow-hidden bg-blush md:mb-8 lg:max-w-none">
                    <Image src={tier.photo} alt={tier.alt} fill sizes="(min-width: 1280px) 380px, (min-width: 1024px) 30vw, (min-width: 448px) 448px, 100vw" className="object-cover" />
                  </div>
                  <h3 className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.05]">{tier.name}</h3>
                  <p className="mt-3 max-w-xs text-base leading-relaxed text-muted md:mt-5">{tier.contents}</p>
                  <p className="mt-4 text-[17px] font-medium text-rose lg:mt-auto lg:pt-8">{formatPrice(tier.priceCents)}</p>
                  <div className="mt-5">
                    <GiftButton label="Choose this box" hint={`, ${tier.name}`} box={tier.name} className="cta" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <ClosingBanner
          id="gift"
          tone="ink"
          photo="/images/banners/mocha-romper-banner.webp"
          alt="A woman in The Romper in Mocha smiles down at a black gift box tied in pink ribbon"
          focus="78% 20%"
          title={
            <>
              The call is coming. Are you going to <em className="text-pink">pick up?</em>
            </>
          }
          line="Choose their gift and write your note. We handle the rest."
        >
          <GiftButton label={giftLabel()} />
        </ClosingBanner>
      </main>
      <SiteFooter />
    </>
  );
}
