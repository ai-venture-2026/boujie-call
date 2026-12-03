---
name: gift-box-prices-and-contents-from-the-owner-s-dec-2-answers-
title: Gift box prices and contents from the owner's Dec 2 answers: Mini Call $75, Signature Call $150, Boujie Experience $250 on the Send a Call page and everywhere the boxes appear
created: 2026-12-03T21:46:03.603Z
updated: 2026-12-03T21:46:03.603Z
runs: 1
completed: 1
abandoned: 0
gateFailures: 5
lastCycle: 20261203-c04b8c
tags: gift, box, prices, contents, owner, dec, answers, mini, src
---
# Gift box prices and contents from the owner's Dec 2 answers: Mini Call $75, Signature Call $150, Boujie Experience $250 on the Send a Call page and everywhere the boxes appear

## When to use
Requests like:
- "Gift box prices and contents from the owner's Dec 2 answers: Mini Call $75, Signature Call $150, Boujie Experience $250 on the Send a Call page and everywhere the boxes appear"

## Playbook
Files touched:
- CHANGELOG.md
- src/app/send-a-call/page.test.tsx
- src/app/send-a-call/page.tsx
- src/app/send-a-call/start/start.test.tsx
- src/components/gift-button.test.tsx
- src/lib/content.ts

Acceptance criteria that passed:
- The Send a Call page shows The Mini Call $75.00, The Signature Call $150.00 and The Boujie Experience $250.00, each with its new contents line.
- The page shows "Standard shipping included." and no longer shows $40.00, $55.00, "Most popular" or "Contents confirmed at launch."
- The "Inside a Boujie Call" list has 7 entries (the pieces, eye mask, scrunchie, slippers, satin robe, candle, blush box), each saying which boxes include it, and none of satin sleep set, forever rose, body mist, call card or luxury box.
- The gift pop-up and the /send-a-call/start form show $75.00, $150.00 and $250.00.
- The Send a Call page shows "A personal note, tucked inside their box." as the second Call step, and no longer shows "call card".
- Full test suite, lint and build pass.

Gate runs: 13 (5 failed)

## Known failures
- plan gate, criteria quality failed 3 time(s): 1 criterion(s) are descriptions, not verifiable outcomes. state what can be observed (status code, value, visible effect):
- code gate, scope failed 1 time(s): 5 changed file(s) are not in the plan's "## Files to touch":
- release gate, clean tree failed 1 time(s): uncommitted changes:
- release gate, commits failed 1 time(s): no commits since cycle start

## Notes
- 2026-12-04: PR #83 merged to develop (base verified develop). staging.boujiecall.com/send-a-call returns 200 and shows $75.00, $150.00, $250.00, Standard shipping included, Inside a Boujie Call with which-box notes and the tucked-in note step; none of $40.00, $55.00, Most popular, Contents confirmed at launch, call card, sleep set, Forever rose.
- Gate failures were wording, not code: the plan gate rejected a criterion containing the word works (vague) and the scope check needs bare file paths under Files to touch, no notes after them. unslopped commit needs files staged first.
- The second-agent review could not run: the context-mode plugin rewrites Agent calls after auto mode approves them. Review done by hand (grep for leftovers and contradicting copy); 3 minor findings, 2 logged as debt.
