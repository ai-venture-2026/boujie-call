---
name: size-charts-from-the-owner-s-dec-2-charts-boujie-set-top-and
title: Size charts from the owner's Dec 2 charts: Boujie Set top and shorts guide, Romper front length, Slip Dress back length, Help size answer
created: 2026-12-03T18:53:02.310Z
updated: 2026-12-03T18:53:02.310Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 1
lastCycle: 20261202-c31dea
tags: size, charts, owner, dec, boujie, set, top, src
---
# Size charts from the owner's Dec 2 charts: Boujie Set top and shorts guide, Romper front length, Slip Dress back length, Help size answer

## When to use
Requests like:
- "Size charts from the owner's Dec 2 charts: Boujie Set top and shorts guide, Romper front length, Slip Dress back length, Help size answer"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/content-accuracy.test.tsx
- src/app/help/help.test.tsx
- src/app/shop/shop.test.tsx
- src/components/product-view.tsx
- src/components/size-guide.tsx
- src/lib/help.ts
- src/lib/products.ts

Acceptance criteria that passed:
- The Boujie Set page has a Size guide with a Top table (Bust, Waist, Hem, Front length) and a Shorts table (Waist, Front length, Back length).
- The Boujie Set M top row reads 27.6 / 70, 23.6 / 60, 26.8 / 68, 8.1 / 20.7 and the M shorts row reads 19.4 / 49.4, 6.6 / 16.7, 9.0 / 22.8.
- The Romper guide columns are Bust, Waist, Front length, Leg opening, with XL front length 16.1 / 40.9.
- The Slip Dress guide columns are Bust, Waist, Hem, Front length, Back length, with M back length 21.7 / 55.2.
- Help answers How do I find my size?
- At 320px wide the open Size guide does not make the page scroll sideways.
- Full test suite, lint and build pass.

Gate runs: 9 (1 failed)

## Known failures
- code gate, style failed 1 time(s): 1 style problem(s) in the diff. write precisely and directly:

## Notes
- 2026-12-04: PR #82 merged to develop (base verified develop before merge). Staging returns 200 on the three product pages and Help; Help shows "How do I find my size?"; the served product page scripts carry the new labels Shorts, Back length, Front length, Leg opening.
- The one failed gate was code (keyboard scroll on the chart box and missing full chart tests); fixed in 4ddb323 before review. Lesson: a scroll box needs tabIndex and a label from the start, and chart tests should assert every row, not one sample.
- The size tables render only inside the dialog, so a plain HTML fetch of staging cannot see them; check the served scripts or open the dialog in a browser.
