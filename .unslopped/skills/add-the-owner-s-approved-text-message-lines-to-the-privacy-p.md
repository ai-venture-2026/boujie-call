---
name: add-the-owner-s-approved-text-message-lines-to-the-privacy-p
title: Add the owner's approved text-message lines to the Privacy Policy and Terms of Service (owner answer Dec 5)
created: 2026-12-04T16:28:09.058Z
updated: 2026-12-04T16:28:09.058Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 2
lastCycle: 20261204-30891e
tags: add, owner, approved, text-message, lines, privacy, policy, terms, src
---
# Add the owner's approved text-message lines to the Privacy Policy and Terms of Service (owner answer Dec 5)

## When to use
Requests like:
- "Add the owner's approved text-message lines to the Privacy Policy and Terms of Service (owner answer Dec 5)"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/help/help.test.tsx
- src/lib/help.ts

Acceptance criteria that passed:
- /privacy shows a "Text messages" section with the approved privacy line, word for word.
- /terms shows "12. Text messages" with the approved terms line, word for word, and Contact is "13. Contact us".
- Privacy and Terms say "Last updated Dec 5, 2026"; Shipping and Refunds still say "Last updated Nov 28, 2026".
- Full test suite, lint and build pass.

Gate runs: 10 (2 failed)

## Known failures
- code gate, scope failed 1 time(s): 2 changed file(s) are not in the plan's "## Files to touch":
- code gate, style failed 1 time(s): 1 style problem(s) in the diff. write precisely and directly:
- release gate, clean tree failed 1 time(s): uncommitted changes:

## Notes
- 2026-12-05 staging after PR #86 merged to develop: /privacy, /terms, /shipping, /refunds return 200; 11 of 11 text checks pass (Privacy Text messages line, Terms 12. Text messages with STOP and HELP, 13. Contact us, Dec 5 dates on Privacy and Terms, Nov 28 on Shipping and Refunds).
- Gates failed then fixed at code (plan listed files with a colon and reason, which the scope check does not parse; test name bundled two outcomes) and release (review record and debt log left uncommitted). List bare paths under Files to touch and commit the review record before running release.
- Review: 1 major, 4 minor, all owner wording or follow-ups, logged in DEBT.md. Shopify's own policy copies still need the same lines (Alex, checklist).
