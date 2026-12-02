---
name: red-boujie-set-placeholder-a-coming-soon-red-swatch-and-shop
title: Red Boujie Set placeholder: a Coming soon Red swatch and Shop card with an Image to come frame, not buyable, until the owner's photos arrive
created: 2026-11-24T14:56:34.520Z
updated: 2026-11-24T14:56:34.520Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 0
lastCycle: 20261124-28dbed
tags: red, boujie, set, placeholder, coming, soon, swatch, src
---
# Red Boujie Set placeholder: a Coming soon Red swatch and Shop card with an Image to come frame, not buyable, until the owner's photos arrive

## When to use
Requests like:
- "Red Boujie Set placeholder: a Coming soon Red swatch and Shop card with an Image to come frame, not buyable, until the owner's photos arrive"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/availability.test.tsx
- src/app/page.tsx
- src/app/shop/shop.test.tsx
- src/components/gift-button.tsx
- src/components/product-view.tsx
- src/components/send-call-form.tsx
- src/components/shop-grid.tsx
- src/lib/bag.test.ts
- src/lib/bag.ts
- src/lib/checkout.test.ts
- src/lib/checkout.ts
- src/lib/products.test.ts
- src/lib/products.ts
- src/lib/send-call.test.ts
- src/lib/send-call.ts

Acceptance criteria that passed:
- The Shop shows a Red Boujie Set card with Image to come and a Coming soon pill.
- The Red Shop card's price line reads Coming soon.
- The Boujie Set page offers a Red swatch.
- With Red chosen, the Boujie Set page shows Coming soon and no Add to your bag button.
- Send as a gift on The Boujie Set offers no Red colour.
- The Send a Call form offers no Red colour for The Boujie Set.
- Rose on The Boujie Set still offers Add to your bag.

Gate runs: 8 (0 failed)

## Known failures
- none recorded

## Notes
- Merged as PR #79 into develop on 2026-11-24; staging shows the Red Shop card and the Red swatch on The Boujie Set.
- Review majors I missed: a "not buyable" flag must be enforced on the server paths too (checkout, startCall, bag storage), not only hidden in the UI; one forSale rule now does it. An effect that observes a ref must rerun when that element unmounts and returns.
- To switch Red on: owner photos in assets/inbox/the-boujie-set/red, recolour with assets/inbox/_tools, remove comingSoon from red in src/lib/products.ts, add its studio views, update the swatch hex from the photos; Alex adds Red variants in Shopify.
