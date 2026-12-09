# Known issues

Problems noticed while building and deliberately left for later. One line each, with the file to start from and the date it was logged. Fix, then delete the line.

- **Soon**: costs someone time or blocks a launch step while it exists.
- **Cleanup**: mechanical and safe to batch at a quiet moment.
- **Accepted**: evaluated and staying as is, with the reason, so nobody reopens it.

## Soon

### Send a Call
- The day 75 email asks the sender to email support to resend or redirect a Call; build a sender page with its own link so they can do it themselves. (src/lib/call-messages.ts) 2026-12-09
- Two receivers can both claim the last unit of a size; the second claim's Shopify order may oversell. Check Shopify's oversell setting on draft orders, or re-read stock just before the order. (src/lib/call-jobs.ts) 2026-12-09
- The daily job runs once a day (Vercel Hobby limit), so the 48 hour reminder goes out between 48 and 72 hours; move to hourly on a Pro plan if the owner wants it exact. (vercel.json) 2026-12-09
- Untested against live Shopify: the draft order and gift card mutations (2026-07 Admin API) are written from the docs and covered by mocked tests only. Run one real claim and one forced expiry on a test Call before launch. (src/lib/shopify-admin.ts) 2026-12-09
- `claimCall` has no rate limit; an anonymous caller can force unlimited store lookups with well formed tokens. Throttle per IP at the action or the edge. (src/lib/claim.ts) 2026-11-12
- A text sign-up form with phone, consent and the Terms 12 disclosure is needed before Twilio carrier registration. (src/lib/help.ts) 2026-12-04
- Privacy sharing, use and choices sections should carve out mobile numbers and mention STOP, so they agree with the Dec 5 Text messages line. (src/lib/help.ts) 2026-12-04
- The Send a Call closing photo shows a black box with pink ribbon; swap for the owner's blush box photo. (src/app/send-a-call/page.tsx) 2026-12-03

### Checkout and launch
- Checkout server actions (`startCheckout`, `startBoxCheckout`, `orderPlaced`) have no rate limit; add a Vercel firewall rate limit at launch. A cookie does not help, since scripts send their own. (src/lib/checkout.ts) 2026-11-18
- Set `NEXT_PUBLIC_SITE_URL=https://boujiecall.com` for Production and redirect boujie-call.vercel.app to boujiecall.com, then check the live canonical tags. (src/lib/content.ts) 2026-12-04
- The hidden bag offer line bases free shipping on piece count; the policy says free on $70 or more. Base it on the subtotal before switching the offer on. (src/lib/bag.ts) 2026-12-02
- The bag free shipping note compares the pre-discount subtotal to $70 while Shopify checks after discounts; safe at $48 pieces, revisit if prices or discounts change. (src/lib/bag.ts) 2026-12-04
- Live price comes from the first variant only; use `priceRange.minVariantPrice` if variants ever differ in price. (src/lib/shopify.ts) 2026-11-09
- The privacy policy names the Shopify privacy portal without a link; ask the owner for the URL. (src/lib/help.ts) 2026-12-02

### Site
- Home piece cards show the Boujie Set with a price while it is a draft in Shopify; Home reads the built-in product list, so it cannot show Coming soon or Sold out. (src/app/page.tsx) 2026-11-18
- Lighthouse (local build, simulated mobile): LCP 3.5 to 5.5 s on Home, Shop, product, Send a Call and About; render delay is 1 to 4 s. Re-measure with PageSpeed Insights on the live site before tuning; the hero carousel is the first suspect. (src/app/page.tsx) 2026-11-12
- The Home detail Romper packshot has no contact shadow; add it once the new pink photos set the garment position. (src/app/page.tsx) 2026-10-29

### Tooling and tests
- `npm audit` reports 8 issues in dev tooling (1 critical cross-spawn, 7 moderate minimatch and typescript-eslint); none ship to the site. Update the eslint tooling. (package-lock.json) 2026-12-05
- Keep the photo mask and recolour scripts (Swift Vision mask, sharp recolour) in the repo, for example scripts/photos; they were rebuilt twice after a scratchpad was cleared. (assets/pink-batch/README.md) 2026-11-24
- content-accuracy tests check only the old offer text; also assert the offer bar element is absent. (src/app/content-accuracy.test.tsx) 2026-11-13
- The fabric row test restores the Slip Dress to null instead of its saved fabric and care. (src/app/shop/shop.test.tsx) 2026-11-13

## Cleanup
- eslint 9.39.5 is past end of support; upgrade to the supported major with eslint-config-next. (package.json) 2026-11-11
- A hero slide tapped before the page load event fades out empty when a second slide is tapped, until load; keep visited slides mounted. (src/components/hero-carousel.tsx) 2026-11-18
- Gift pop-up: share one /api/stock read across gift buttons and reuse product.stock on product pages; add tests for siteName-mapped stock keys and a sold-out Send as a gift prefill. (src/components/gift-button.tsx) 2026-12-04
- The product photo blend helper is copied into four test files and checks only the literal mix-blend-multiply class. (src/app/bag/bag.test.tsx) 2026-11-03
- The pink swap test samples one background patch per photo; add a second opposite patch for a wider margin over beige. (src/lib/images.test.ts) 2026-11-03
- The product photo test checks border pixels only; add an interior garment patch compared against the white originals. (src/lib/product-photos.test.ts) 2026-11-03

## Accepted
- Claims accept the 50 states and DC only; APO/FPO and territories (PR, GU, VI) are refused and the ZIP is not matched to the state. Owner to confirm. (src/lib/claim.ts) 2026-11-12
- A second checkout overwrites bc-checkout; if the first cart was paid in another tab its pieces stay in the bag. (src/lib/bag.ts) 2026-11-12
- Shopify answers null for an expired cart as well as a completed one; a cart expiring inside the 7 day window would clear an abandoned bag. An orders/create webhook would remove the guess. (src/lib/checkout.ts) 2026-11-12
- Switching checkout off after launch pauses the order check, so a shopper who paid just before keeps a full bag; it clears when checkout is back on within 7 days. Put this in the launch rollback notes. (src/lib/checkout.ts) 2026-11-18
- Landscape on notched iPhones: body side inset padding leaves cream strips beside full bleed sections. Accepted by Alex 2026-11-13: rare view, the fix touches 34 padding uses in 18 files. (src/app/globals.css) 2026-10-29
- Diptych labels sit at different heights when the night headline wraps one line more; pin them to the panel foot if the owner wants them level. (src/app/page.tsx) 2026-10-29
- Product photo backgrounds encode as #FAEEF2 after lossy webp, one red level off #F9EEF2; re-encode lossless if a seam ever shows. (public/images/products) 2026-11-03
- The gift strip ribbon master is 1200 px wide, below the 2500 px landscape rule; displays sharp at its size. Ask Alex for a larger export when convenient. (assets/shoot/home/strip-a-ribbon.png) 2026-11-03
- A Coming soon piece keeps its price in the product page header; Alex agreed 2026-11-09 so visitors see what it will cost. (src/app/shop/[slug]/page.tsx) 2026-11-09
- The gallery uses matchMedia addEventListener with no addListener fallback; Safari 13 and older would throw, outside Next 16 browser support. (src/components/product-view.tsx) 2026-11-09
- The product photo column ignores the holiday bar on laptops (36px) until Dec 20. (src/components/product-view.tsx) 2026-12-03
