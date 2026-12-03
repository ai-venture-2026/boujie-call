---
name: holiday-banner-10-days-of-christmas-dec-10-to-19-with-order-
title: Holiday banner: 10 Days of Christmas Dec 10 to 19 with order-by dates Dec 14 standard and Dec 18 expedited, across the site
created: 2026-12-03T21:57:12.487Z
updated: 2026-12-03T21:57:12.487Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 2
lastCycle: 20261203-8e3526
tags: holiday, banner, 10, days, christmas, dec, 19, src
---
# Holiday banner: 10 Days of Christmas Dec 10 to 19 with order-by dates Dec 14 standard and Dec 18 expedited, across the site

## When to use
Requests like:
- "Holiday banner: 10 Days of Christmas Dec 10 to 19 with order-by dates Dec 14 standard and Dec 18 expedited, across the site"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/about/page.tsx
- src/app/globals.css
- src/app/layout.tsx
- src/app/send-a-call/page.test.tsx
- src/app/send-a-call/page.tsx
- src/components/hero-carousel.tsx
- src/components/holiday-bar.test.tsx
- src/components/holiday-bar.tsx
- src/lib/content.test.ts
- src/lib/content.ts

Acceptance criteria that passed:
- Before noon Eastern Dec 14, every page shows "10 Days of Christmas, Dec 10 to 19. Order by Dec 14 for Christmas delivery, or by Dec 18 with expedited shipping." above the header.
- From noon Eastern Dec 14 until noon Eastern Dec 18, the bar shows "Still time for Christmas: choose expedited shipping by noon ET, Dec 18."
- From noon Eastern Dec 18 to the end of Dec 19 Eastern, the bar shows "10 Days of Christmas ends Dec 19. Christmas delivery has closed."
- From Dec 20 Eastern, no holiday bar is rendered on any page.
- Clicking the bar opens /shipping, and the bar shows a visible focus ring when reached with the keyboard.
- The bag shows no free shipping note because of the holiday bar (getOffer stays null).
- Full test suite, lint and build pass.

Gate runs: 10 (2 failed)

## Known failures
- code gate, style failed 1 time(s): 1 style problem(s) in the diff. write precisely and directly:
- release gate, style failed 1 time(s): 1 style problem(s) in the diff. write precisely and directly:

## Notes
- 2026-12-04: PR #84 merged to develop (base verified). Staging: 7 of 7 pages checked (home, about, send-a-call, shop, a product, help, shipping) return 200 with the holiday bar linking to /shipping, phone and laptop lines both present; home, about and send-a-call heroes carry the bar height subtraction.
- Review caught a regression in this cycle's own change: the bar pushed 100svh heroes below the first screen (about 76px on phones). Lesson: anything added above the sticky header must have a fixed height that full-screen sections subtract. Fixed with --holiday-bar and a shorter phone line.
- Release style gate rejected a test that checked two outcomes; Alex approved splitting it into two tests with the same checks.
- Agent tool still blocked by the context-mode plugin rewriting calls; reviews done by hand.
