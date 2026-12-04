---
name: send-a-box-the-sender-picks-a-gift-box-its-pieces-sizes-and-
title: Send a Box: the sender picks a gift box, its pieces, sizes and colours and a note, pays through Shopify checkout, and the box ships straight to the receiver
created: 2026-12-04T16:07:03.278Z
updated: 2026-12-04T16:07:03.278Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 2
lastCycle: 20261203-37d132
tags: send, box, sender, picks, gift, pieces, sizes, src
---
# Send a Box: the sender picks a gift box, its pieces, sizes and colours and a note, pays through Shopify checkout, and the box ships straight to the receiver

## When to use
Requests like:
- "Send a Box: the sender picks a gift box, its pieces, sizes and colours and a note, pays through Shopify checkout, and the box ships straight to the receiver"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/help/help.test.tsx
- src/components/gift-button.test.tsx
- src/components/gift-button.tsx
- src/lib/checkout.test.ts
- src/lib/checkout.ts
- src/lib/content.ts
- src/lib/help.ts
- src/lib/shopify.ts

Acceptance criteria that passed:
- The gift pop-up's first step shows "How should it arrive?" with Send a Box selectable and Send a Call shown as Coming soon and not selectable.
- With Send a Box, The Mini Call shows 1 piece slot, The Signature Call 2 and The Boujie Experience 3, each asking piece, colour and size; Next stays disabled until every slot is filled.
- Step 2 for Send a Box shows Your name, Their first name and Your note, no email fields, and the line "You'll enter their address at checkout."
- On success, Continue to checkout sends the browser to the Shopify checkout URL that startBoxCheckout returns.
- startBoxCheckout creates a Shopify cart with one line of the box product's variant and attributes Piece 1 to Piece N ("The Romper, Mocha, M"), To, From and Note.
- startBoxCheckout returns "Checkout opens soon." when checkout is off, "This box opens soon." when the box product is not in Shopify, "The Romper in Mocha, M is sold out" for a sold-out piece, and an error for a wrong piece count, an unknown size or a note over 300 characters, without creating a cart.
- Help says Send a Box takes their address at checkout and Send a Call lets them enter their own.
- Full test suite, lint and build pass.

Gate runs: 10 (2 failed)

## Known failures
- code gate, style failed 1 time(s): 5 style problem(s) in the diff. write precisely and directly:
- test gate, test failed 1 time(s): Tests  1 failed | 807 passed (808)

## Notes
- 2026-12-05 staging check, headless Chrome on /send-a-call: "How should it arrive?" present, Send a Box chosen, Send a Call disabled with Coming soon; tiers $75, $150, $250; The Boujie Experience shows 3 slots, each with piece, colour and size groups; step 2 has 0 email fields (Your name, Their first name, Your note); Continue to checkout answers "This box opens soon."
- That answer means staging checkout is on and the box products are not yet on the Headless channel. Box checkout to Shopify stays unverified until Alex creates mini-call, signature-call and boujie-experience; rerun the handoff flow then, before the Dec 8 test order.
- Gates failed then fixed at code and test; review left 2 minor findings, none blocking.
- The headless check needs a visible-button filter: the hidden mobile menu button also carries aria-haspopup="dialog".
