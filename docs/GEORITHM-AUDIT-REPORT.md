# Georithm Audit Report: Boujie Call

**Audit Date:** December 21, 2026 (re-audit; first audit December 9, 2026, score 37/100)
**URL:** https://boujiecall.com (audited as a production-style build of `develop`, because the live domain is still behind a password)
**Business Type:** E-commerce (luxury nightwear and gift boxes, US only)
**Pages Analyzed:** 14 routes, phone and desktop

> How this was measured: the `develop` branch was built with `VERCEL_ENV=production` and `NEXT_PUBLIC_SITE_URL=https://boujiecall.com`, so robots, canonicals, sitemap and structured data match what search engines will see after launch. Nothing off-site could be scored because the brand has no public footprint yet.

---

## Executive Summary

**Overall Georithm Score: 58/100 (Poor), up from 37/100 on December 9.**

The site is now technically sound and easy for AI tools to read: structured data, a full llms.txt, product and FAQ markup, security headers and fast pages are in place. What holds the score down is not code. The brand has no third-party mentions yet, there is no founder or "about the maker" content, and several product facts (care, lining, model size, legal entity) are still missing from the pages.

### Score Breakdown

| Category | Dec 9 | Now | Weight | Weighted |
|---|---|---|---|---|
| AI Citability | 55 | 82 | 25% | 20.5 |
| Brand Authority | 5 | 3 | 20% | 0.6 |
| Content E-E-A-T | 34 | 52 | 20% | 10.4 |
| Technical Georithm | 77 | 90 | 15% | 13.5 |
| Schema & Structured Data | 5 | 70 | 10% | 7.0 |
| Platform Optimization | 35 | 58 | 10% | 5.8 |
| **Overall Georithm Score** | **37** | **58** | | **57.8** |

Platform detail: Google AI Overviews 66, ChatGPT 58, Perplexity 52, Bing Copilot 50, Gemini 40.

Tags used below: **OWNER** needs the shop owner, **ALEX** needs off-site work by Alex, **DEV** needs the developer, **CODE** can be fixed in the repo.

---

## What Improved Since December 9

- Structured data went from almost nothing to OnlineStore, WebSite, ProductGroup with colour and size variants, offers, shipping and return details, FAQPage, BreadcrumbList, and an ItemList of the three gift boxes (5 to 70).
- Titles and descriptions now carry search wording on Shop, Gifts, About and Help; descriptions are 140 to 160 characters.
- Product pages gained Fit, Shipping and Returns rows and a link to the gift boxes; Help gained four answers.
- `llms.txt` exists and is built from the same data as the pages.
- Security headers added (nosniff, frame, referrer, permissions).
- Phone hero images load at the right size: Home Lighthouse mobile 68 to 97 to 100. All Lighthouse scores 89 to 100, accessibility 100.
- `sameAs` links the TikTok and Instagram profiles.

## Critical Issues

None open. (The only "noindex" is the intentional block on non-production hosts.)

## High Priority Issues

1. **No third-party presence at all** (Brand Authority 3). No press, reviews, Reddit, YouTube, Wikipedia or directory listings. **ALEX / OWNER**
2. **No founder or maker story on About.** The only founder mention is a quote. No name, background or craft detail, which is the biggest gap in E-E-A-T. **OWNER**
3. **Live domain not yet reachable by crawlers.** Password protection, `NEXT_PUBLIC_SITE_URL`, www and vercel.app redirects, and the develop to main release are pending. **DEV**
4. **Search Console, Bing Webmaster Tools, Merchant Center and Business Profile not set up.** **ALEX**

## Medium Priority Issues

5. Product facts missing from pages: care instructions, lining, model size and height. **OWNER**
6. Legal entity (LLC name) and P.O. box not shown; no `gtin`/`mpn`. **OWNER**
7. No branded email (support uses a Gmail address). **OWNER**
8. No reviews or ratings, and none may be invented. They come after real orders. **OWNER / later**
9. Send a Call still reads "coming soon" on Gifts and in llms.txt until the dev switches it on. **DEV**
10. Shipping policy still has a "Holiday cutoffs" paragraph with dates that have passed (Dec 14 and 18). **OWNER**
11. Gemini readiness is lowest (40): it leans on YouTube and Google Business signals the brand does not have yet. **ALEX**

## Low Priority Issues

12. Product pages repeat the full shipping and return blocks for every colour and size variant (about 80 KB of markup). Works, but heavy. **CODE (optional)**
13. Interior pages could use more internal links between related products. **CODE**
14. `/_vercel/insights/script.js` returns 404 until Web Analytics is switched on in Vercel. **ALEX**

## Fixed in the Follow-up Branch (`feat/seo-audit-fixes`)

- Sitemap `lastModified` now uses real per-page dates (was one shared build time).
- Visible "Last updated" dates on About, Help and product pages.
- Offers say shipping is free on orders of $70 or more (with the $10 rate for under $70); the return policy mentions the 7-day wrong-item or damaged-piece rule.
- `llms.txt` now includes every Help answer, not only the questions.
- `/shop` ItemList carries images; FAQ carries `dateModified`.
- `x-powered-by` header removed; `robots.txt` hides `/bag`, `/api/` and `/call/` when live.

---

## Category Deep Dives

### AI Citability (82/100)
Pages lead with short, self-contained facts (price, fabric, shipping, returns) that a model can quote on its own. Help answers are direct and 40 to 80 words. Still weak: no first-hand detail (fit notes, wear feedback) because none exists yet.

### Brand Authority (3/100)
Pre-launch. Only the brand's own TikTok and Instagram exist. Nothing independent says the brand exists. This cannot be fixed in code and will move only with launch, press, creator gifting and reviews.

### Content E-E-A-T (52/100)
Trust basics are present: contact email, policies with dates, honest return terms, no fake reviews. Experience and expertise are thin: no named founder, no process, no care guidance.

### Technical Georithm (90/100)
Server-rendered HTML, one h1 per page, canonical tags, clean sitemap and robots, no broken links or images, no sideways scroll, security headers, fast loads. Remaining: HSTS check on the final host, redirects.

### Schema & Structured Data (70/100)
Valid and consistent with visible content. Open: no `gtin`/`mpn`, no reviews (correctly), variant blocks are heavy.

### Platform Optimization (58/100)
Google AI Overviews 66, ChatGPT 58, Perplexity 52, Bing Copilot 50, Gemini 40. Crawler access is open when live. Gains now depend on off-site presence.

---

## Quick Wins

1. Release `develop` to `main` and open the domain to crawlers. **DEV** (needs Alex's explicit go)
2. Set up Search Console and Bing Webmaster Tools and submit the sitemap. **ALEX**
3. Get the founder story, care, lining and model size from the owner and add them. **OWNER**
4. Update the shipping policy's holiday paragraph. **OWNER**
5. Switch on Web Analytics in Vercel. **ALEX**

## 30-Day Action Plan

### Week 1: Go live
- [ ] Release to `main`, set `NEXT_PUBLIC_SITE_URL`, add redirects (DEV)
- [ ] Submit sitemap to Google and Bing (ALEX)
- [ ] Fix the holiday-cutoffs paragraph (OWNER)

### Week 2: Owner facts
- [ ] Founder story, care, lining, model size (OWNER)
- [ ] Legal entity and P.O. box wording (OWNER)

### Week 3: Presence
- [ ] Google Business Profile and Merchant Center (ALEX)
- [ ] Pinterest and a first YouTube/TikTok video per piece (ALEX / OWNER)

### Week 4: Proof
- [ ] Ask first customers for reviews, then add real review markup (OWNER)
- [ ] Re-run this audit and compare

---

## Appendix: Pages Analyzed

| URL | Notes |
|---|---|
| / | Lighthouse 100; schema OnlineStore + WebSite |
| /shop | 97; ItemList |
| /shop/the-slip-dress, /shop/the-boujie-set, /shop/the-romper | 95; ProductGroup, breadcrumbs |
| /gifts | 96 to 99; three box Products |
| /about | 95 to 97; no founder story |
| /help | 100; FAQPage |
| /shipping, /refunds | 100 |
| /terms | 93 |
| /privacy | 89 |
| /llms.txt, /robots.txt, /sitemap.xml | present and valid |

Two subagent claims were checked against the HTML and corrected: the business data does include `sameAs`, and /gifts does include a box ItemList.
