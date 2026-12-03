---
name: policy-pages-the-owner-s-privacy-terms-shipping-and-returns-
title: Policy pages: the owner's Privacy, Terms, Shipping and Returns text on the site, with Help answers for shipping and returns
created: 2026-12-02T18:22:50.244Z
updated: 2026-12-02T18:22:50.244Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 1
lastCycle: 20261202-7f1bd1
tags: policy, pages, owner, privacy, terms, shipping, returns, text, src
---
# Policy pages: the owner's Privacy, Terms, Shipping and Returns text on the site, with Help answers for shipping and returns

## When to use
Requests like:
- "Policy pages: the owner's Privacy, Terms, Shipping and Returns text on the site, with Help answers for shipping and returns"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/help/help.test.tsx
- src/app/help/page.tsx
- src/app/refunds/page.tsx
- src/app/seo.test.tsx
- src/app/shipping/page.tsx
- src/lib/help.ts

Acceptance criteria that passed:
- /privacy, /terms, /shipping and /refunds each show her text with its headings and "Last updated 28 November 2026".
- The footer Help column links Help, Privacy Policy, Terms of Service, Shipping Policy and Refunds and Exchanges, and the sitemap lists all five.
- /shipping states $10 standard, $18 expedited and free standard shipping on $70 or more; no page says $20.
- Help answers how long shipping takes and the returns policy; the size question stays hidden.
- A policy without text still returns not found and stays out of the footer and sitemap.
- Full test suite, lint and build pass.

Gate runs: 9 (1 failed)

## Known failures
- code gate, style failed 1 time(s): 1 style problem(s) in the diff. write precisely and directly:

## Notes
- Staging after merge (PR #81): /privacy, /terms, /shipping and /refunds return 200 with "Last updated Nov 28, 2026"; Home footer links all four; Help shows the estimated shipping and final sale answers.
- Review caught that rewriting her shipping table dropped "Estimated delivery", turning estimates into promises, and that the date format changed. Lesson: when reshaping an owner's legal text, keep every qualifier from table headers and her date format, and have a reviewer diff it against the source programmatically.
- The style gate flags a test that checks two values; one assertion per test name.
