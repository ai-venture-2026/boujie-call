---
name: bag-and-mini-bag-show-how-far-the-chosen-pieces-are-from-fre
title: Bag and mini bag show how far the chosen pieces are from free standard shipping at $70, from the bag total instead of piece count
created: 2026-12-04T16:59:54.133Z
updated: 2026-12-04T16:59:54.133Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 1
lastCycle: 20261204-57ce1d
tags: bag, mini, show, far, chosen, pieces, free, src
---
# Bag and mini bag show how far the chosen pieces are from free standard shipping at $70, from the bag total instead of piece count

## When to use
Requests like:
- "Bag and mini bag show how far the chosen pieces are from free standard shipping at $70, from the bag total instead of piece count"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/bag/bag.test.tsx
- src/app/content-accuracy.test.tsx
- src/components/bag-view.tsx
- src/components/holiday-bar.test.tsx
- src/components/mini-bag.test.tsx
- src/components/mini-bag.tsx
- src/lib/bag.ts

Acceptance criteria that passed:
- With one $48 piece ticked, the bag says "Add $22.00 more for free shipping".
- With $70 or more ticked, the bag says "You've unlocked free shipping".
- Rejection: an unticked piece does not count toward $70.
- The mini bag shows the same note from the same total.
- The note shows while the promotional line (getOffer) stays null, and the holiday bar leaves it null.
- Full test suite, lint and build pass.

Gate runs: 9 (1 failed)

## Known failures
- test gate, test failed 1 time(s): ❯ src/app/content-accuracy.test.tsx (21 tests | 1 failed) 4372ms

## Notes
- 2026-12-05 staging after PR #88 merged to develop (headless Chrome, bag seeded in localStorage): one Slip Dress ($48.00) shows "Add $22.00 more for free shipping" in the bag and mini bag; Slip Dress plus Romper ($96.00) shows "You've unlocked free shipping"; unticking the Slip Dress returns to "Add $22.00 more". Both notes sit in the polite live region; layout matches the screenshot before the change.
- Gates failed then fixed at test: a Nov 13 content-accuracy test still asserted no free shipping claim. Lesson: when Alex reverses an earlier decision, grep tests for the old wording before the red run, so every test that encodes it changes in the plan, not at the gate.
- Review: no code-level major; the pre-discount edge is logged as debt and Alex's Dec 3 Shopify shipping tick covers the $70 rate, confirmed again by the Dec 8 test order.
