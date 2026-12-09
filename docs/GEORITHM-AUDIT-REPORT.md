# Georithm Audit Report: Boujie Call

**Audit date:** December 9, 2026
**URL audited:** https://boujie-call.vercel.app (the new site). boujiecall.com still serves the old Squarespace site, which is private and set to noindex.
**Business type:** E-commerce: women's nightwear and gift boxes, shipping to the US only
**Pages analyzed:** 12, every URL in the sitemap

---

## Executive summary

**Overall Georithm Score: 37/100 (Critical)**

The technical base is strong. Every page renders on the server, robots.txt lets every AI crawler in, pages respond in under 0.35 seconds, and each page has one H1 and a real 404. The low score has three causes:
- **No structured data.** The site has no schema.org markup of any kind.
- **Thin pages.** Product pages carry about 90 words of copy each.
- **No presence elsewhere online yet,** which is normal before launch.

The most urgent fix is the canonical host. Every canonical link, the sitemap and the social preview URLs point at `boujie-call.vercel.app`. If boujiecall.com is repointed without changing this, search engines will treat the vercel.app address as the real site, and the brand domain will collect no ranking credit.

| Category | Score | Weight | Weighted |
|---|---|---|---|
| AI citability | 55/100 | 25% | 13.8 |
| Brand authority | 5/100 | 20% | 1.0 |
| Content E-E-A-T | 34/100 | 20% | 6.8 |
| Technical readiness | 77/100 | 15% | 11.6 |
| Schema and structured data | 5/100 | 10% | 0.5 |
| Platform optimization | 35/100 | 10% | 3.5 |
| **Overall** | | | **37/100** |

Brand authority (5) will stay low until the brand exists outside its own site and Instagram: press, a Google Business Profile, real customer posts. No code change fixes that. Everything else can move fast. Once structured data, deeper product pages and the domain cutover are done, the score should land in the 55–65 range.

---

## Critical issues

1. **No structured data on any page.**
   - Missing types: Organization, WebSite, Product with Offer, FAQPage, BreadcrumbList.
   - Without these, Google can't show product listings with price and stock, and AI engines can't read prices, sizes or policies reliably.
2. **The canonical host is wrong for launch.**
   - `SITE_URL` (`src/lib/content.ts`) falls back to the vercel.app host and is fixed when the site is built.
   - Canonicals, the sitemap and social preview URLs all name vercel.app.
3. **The About page contradicts the shipping policy.**
   - It says gifts can be sent to "anyone, anywhere, anytime", but the site ships only within the US.
   - An AI answer could repeat the wrong claim.

## High priority

- **Product pages are thin,** about 90 words of real copy each. Missing: care, fit notes, length, lining or sheerness, the model's size, a final-sale note and the shipping line.
- **No business identity.** No "Boujie Call LLC" name (the street address stays private), no contact page, and the About quote is credited only to "Founder".
- **The Help page covers 6 questions.** Buyers will also ask about care, discreet packaging, whether prices show in the box, cancelling, payment methods, using the gift credit, P.O. boxes and WELCOME10.
- **Every page shares the same social preview image** (the gift box), so a shared product link doesn't show the product.
- **Only one security header is sent (HSTS).** X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy are missing.

## Medium priority

- **There is no `/llms.txt`,** the file that summarises the site for AI tools.
- **Product photos have empty alt text** on the home and shop pages (`card-photo.tsx`), so Google Images can't index them.
- **The sitemap has no `lastmod` dates.**
- **`og:url` is missing on every page.**
- **The mobile hero loads an oversized image.** It uses `sizes="… 150vh"` on the home, About and gifts pages.
- **Meta descriptions are short** (46–118 characters). They should be 140–160, written from facts the site already states.
- **Pages show no dates** except the policy pages.
- **Spelling is mixed:** "colour" (54 times) and "color" (82 times). The owner's policies use US spelling, so standardise on "color".

## Low priority

- **Home slogans state no facts.** "Curated. Personalized. Unforgettable." tells an AI tool nothing it can repeat; facts such as "gift boxes from $75" would.
- **Fonts:** fewer Cormorant weights would help speed a little.

**Not issues (I checked these against the live site):**
- **Language:** every page has `<html lang="en">`.
- **Colour names:** they are in the server-rendered HTML.
- **Send a Box:** it is not marked "Coming soon"; that label is only on Send a Call.
- **Old Squarespace URLs:** none need redirects, because the old site is private and set to noindex.

---

## Category deep dives

### AI citability (55/100)

The Help FAQ is the strongest content: specific, factual and quotable (shipping times, the final-sale rule, Box vs Call, the 30-day claim). The home, About and product pages are mostly slogans. Below are suggested rewrites that use only facts already on the site. They need a voice check before use.

- **Home subhead.** "Boujie Call sends luxury nightwear gift boxes across the United States. Boxes start at $75, include your personal note, and arrive in our blush box with black satin ribbon."
- **Product pages.** "The Slip Dress is a stretch slip in 76% nylon, 24% spandex. $48, in sizes S to XL." Keep the current line as the second sentence.
- **About.** Change "anyone, anywhere, anytime" to "anyone in the United States".

### Brand authority (5/100)

| Platform | Status |
|---|---|
| Instagram @boujiecall | Exists |
| TikTok @boujiecall | Linked from the site; not checked |
| Wikipedia / Wikidata | None |
| Reddit, YouTube, Pinterest | None found |
| Google Business Profile | None found |
| Press | None |

Searches for "Boujie Call" currently return results about "boujee" slang.

### Content E-E-A-T (34/100)

| Dimension | Score | Evidence |
|---|---|---|
| Experience | 6/25 | No reviews or customer photos yet; the founder is unnamed. |
| Expertise | 8/25 | The fabric and size guides are there; care and fit notes aren't. |
| Authoritativeness | 5/25 | A new brand with no press. |
| Trustworthiness | 15/25 | HTTPS, clear policies with dates, a support email. Missing: a business name and a contact page. |

### Technical readiness (77/100)

**Strong:** server rendering, `lang`, a single H1 per page, real 404s, `noindex` on previews, `next/font`, a preloaded hero image, and HSTS.

**Weak:** security headers, a social preview image for each product, `og:url`, sitemap `lastmod`, the mobile hero image size, and the domain cutover.

### Schema and structured data (5/100)

None exists. The plan:

| Page | Types |
|---|---|
| Every page | `OnlineStore` and `WebSite`, with `sameAs` set to Instagram and TikTok, and a support email `ContactPoint`. **No address.** |
| Product pages | `ProductGroup` with a variant for each color and size. Each offer carries price, availability (from live Shopify stock), shipping details ($10 standard / $18 expedited, free on $70+) and the final-sale `MerchantReturnPolicy`. Plus a `BreadcrumbList`. |
| `/shop` | An `ItemList` of the products. |
| `/gifts` | The three gift boxes as `Product` with `Offer`. |
| `/help` | `FAQPage`. |

Two rules: no `AggregateRating` or `Review` until real reviews exist, and leave out any color marked Coming soon. All of it should be built in `src/lib/schema.ts` from the same live product data the pages show, so it never drifts from what shoppers see.

### Platform optimization (35/100)

| Platform | Score | Top action |
|---|---|---|
| Google AI Overviews | 36 | Product + FAQ schema |
| ChatGPT search | 45 | Organization schema with `sameAs` |
| Perplexity | 41 | `llms.txt`, plus real customer posts after launch |
| Gemini | 19 | Google Business Profile or Merchant Center, and a YouTube unboxing video |
| Bing Copilot | 34 | Bing Webmaster Tools and IndexNow, after the domain move |

**Queries the brand can realistically win:**
- "gift nightwear without knowing her size" (Send a Call, once it opens)
- "luxury nightwear gift box with robe and slippers" (the three-tier comparison)
- "nightwear gift under $100" (the Mini Call at $75, shipping included)
- brand searches

---

## Quick wins (this week, no owner input needed)

1. **Structured data:** Organization, WebSite, Product, FAQPage and BreadcrumbList, generated from the live product data.
2. **About page:** fix the "anywhere" line to say US-only.
3. **Product share previews:** a social preview image for each product, `og:url`, and alt text on the product photos.
4. **Crawler files:** `public/llms.txt` and sitemap `lastmod` dates.
5. **Security and speed:** the security headers, and the mobile hero image size.

## 30-day action plan

### Week 1: Launch foundations (code, done by me; Vercel settings, done by Alex)
- [ ] **Alex, in Vercel:** set `NEXT_PUBLIC_SITE_URL=https://boujiecall.com`, attach the domain (apex as primary), 308 `www` and `boujie-call.vercel.app` to the apex, then redeploy. *Export the Squarespace and Supabase sign-ups first.*
- [ ] Structured data (all types above)
- [ ] The About fix, alt text, social previews for each product, `og:url`, `llms.txt`, sitemap `lastmod`, security headers, hero sizes

### Week 2: Content depth (facts already known)
- [ ] Product pages: the fabric line, the shipping line, the final-sale note, a link to the gift boxes
- [ ] Help: add questions answerable from known facts (WELCOME10 on boxes, gift credit, P.O. box, payment)
- [ ] Meta descriptions of 140–160 characters; standardise on "color"

### Week 3: Owner facts (one message to the owner)
- [ ] Founder first name and story, home state, founding year
- [ ] Care instructions, lining and sheerness, the model's height and size per photo
- [ ] OK to show "Boujie Call LLC" in the footer (name only)
- [ ] Is the note handwritten or printed; are prices hidden in the box

### Week 4: Off-site
- [ ] Google Search Console and Bing Webmaster Tools: verify, submit the sitemap
- [ ] Google Business Profile or Merchant Center
- [ ] Ask early buyers for posts and reviews (real ones only); pitch gift guides
- [ ] Re-run this audit

---

## Appendix: pages analyzed

| URL | Words | Issues |
|---|---|---|
| / | 275 | no schema, slogan copy, empty alt on product photos |
| /shop | 199 | no schema, empty alt on product photos (21 of 22) |
| /send-a-call (becoming /gifts) | 416 | no schema for the gift boxes |
| /about | 285 | "anywhere" contradicts US-only; no founder facts |
| /shop/the-slip-dress | 152 | thin, no Product schema, shared social image |
| /shop/the-boujie-set | 157 | thin, no Product schema, shared social image |
| /shop/the-romper | 152 | thin, no Product schema, shared social image |
| /help | 415 | no FAQPage schema, 6 questions only |
| /privacy, /terms, /shipping, /refunds | 311–597 | fine; dated |

All 12 pages returned 200.
