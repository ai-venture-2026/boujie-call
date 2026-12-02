---
name: owner-answers-dec-2-support-email-boujiecallsupport-gmail-co
title: Owner answers Dec 2: support email Boujiecallsupport@gmail.com, unclaimed gifts become store credit, remove the Red Boujie Set
created: 2026-12-02T17:53:28.807Z
updated: 2026-12-02T17:53:28.807Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 0
lastCycle: 20261202-a0a755
tags: owner, answers, dec, support, email, boujiecallsupport, gmail.com, unclaimed, src
---
# Owner answers Dec 2: support email Boujiecallsupport@gmail.com, unclaimed gifts become store credit, remove the Red Boujie Set

## When to use
Requests like:
- "Owner answers Dec 2: support email Boujiecallsupport@gmail.com, unclaimed gifts become store credit, remove the Red Boujie Set"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/availability.test.tsx
- src/app/help/help.test.tsx
- src/app/shop/shop.test.tsx
- src/lib/bag.test.ts
- src/lib/checkout.test.ts
- src/lib/help.ts
- src/lib/products.test.ts
- src/lib/products.ts
- src/lib/send-call.test.ts

Acceptance criteria that passed:
- The Help page shows Boujiecallsupport@gmail.com as a mailto link, and BoujieCall@gmail.com appears nowhere in src.
- Help answers the unclaimed question with credit toward a new Call, and no page says the sender gets a code.
- The Boujie Set lists After Dark, Powder Blue and Rose only: no Red swatch, Shop card or gift option.
- A colour marked Coming soon still cannot be bought or gifted (tests on a test-only copy pass).
- Full test suite, lint and build pass.

Gate runs: 8 (0 failed)

## Known failures
- none recorded

## Notes
- Staging after merge (PR #80): /help shows Boujiecallsupport@gmail.com 4 times and the credit answer, with no old email or code wording; the Boujie Set page and Shop show no Red.
- Review caught that moving Red tests to a copied product left the gift button, server checks and Home testing an unknown colour instead of the Coming soon rule. Lesson: when removing the only real example of a rule, put a test example on the real data for each test (push in beforeEach, splice in afterEach), and prove it by flipping the flag: 13 tests failed.
- Card count tests encode the colour list; changing colours means updating those counts in the same change.
