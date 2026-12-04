---
name: grey-out-sold-out-sizes-and-colours-in-the-send-a-box-gift-p
title: Grey out sold-out sizes and colours in the Send a Box gift pop-up, the way product pages do
created: 2026-12-04T16:42:39.328Z
updated: 2026-12-04T16:42:39.328Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 3
lastCycle: 20261204-5c4ff9
tags: grey, sold-out, sizes, colours, send, box, gift, pop-up, src
---
# Grey out sold-out sizes and colours in the Send a Box gift pop-up, the way product pages do

## When to use
Requests like:
- "Grey out sold-out sizes and colours in the Send a Box gift pop-up, the way product pages do"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/api/stock/route.ts
- src/components/gift-button.test.tsx
- src/components/gift-button.tsx
- src/lib/shopify.test.ts

Acceptance criteria that passed:
- GET /api/stock answers each piece's sold-out size keys and leaves out sizes in stock or unknown.
- In Send a Box, a sold-out size for the chosen colour cannot be chosen and is named "<size>, sold out".
- Sizes in stock or with unknown stock stay choosable, including when the stock answer fails.
- Rejection: Next stays unavailable while a chosen size is sold out.
- Full test suite, lint and build pass.

Gate runs: 11 (3 failed)

## Known failures
- code gate, style failed 2 time(s): 1 style problem(s) in the diff. write precisely and directly:
- code gate, lint failed 2 time(s): src/components/gift-button.tsx:83:42 - error TS2345: Argument of type 'object' is not assignable to parameter of type 'SetStateAction<Record
- release gate, clean tree failed 1 time(s): uncommitted changes:

## Notes
- 2026-12-05 staging after PR #87 merged to develop: /api/stock returns 200 with {} (nothing sold out in Shopify today); the pop-up fetches it on open; the status line is present and empty; all 40 size pills across 3 pieces and 10 colours are open, matching Shopify. The struck-through state is proven by tests only until a size runs out.
- Review caught two dead ends the first version left: a chosen size that becomes sold out (new colour, late stock) stayed checked and disabled with no reason. Lesson: when a choice can become invalid, derive the message from current state instead of clearing on events.
- Gates failed then fixed at code (TS type on fetch body, test name with two outcomes) and release (review fixes uncommitted). Staging 404 on a new route right after merge means Vercel is still building; wait for the commit status before checking.
