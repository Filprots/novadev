# ai_completed — ask-a-person-again-after-a-revised-plan

**Date:** 2026-12-28
**Feature:** none — a rule of the testing queue

## What I did
- `test-result escalate` accepts a scenario whose newest result is `partial` or `fail` when the plan's `revision` is higher than the one it was
  walked on. The ask is open until a newer result is written, or the owner skips the second walk (the first result is kept).
- Each result now has its own heading with the plan's revision (`## Scenario 4 — … (rev 3)`), also a second walk of the same scenario, so the
  newest verdict counts. A result without a revision is measured by the ask it answered.
- An ask that is still open is not asked twice. README and the tester's playbook (templates/) say the rule.

## Placement
- `scenarioResults` → `src/test-results.ts`; `recordedVerdicts` reads from it, so there is one reader of result files. No hub.

## Verification
- Three new tests in `tests/tester-testing.test.ts`, seen red first; two old tests changed for the new heading.
- Full suite, in four parts at once with a 60-second limit per test: 917 of 917.
- A real project's open rounds read the same with 0.18.0 and with this branch (`totest --json`).

## Notes
- Only the plan's revision counts, not a project's own files beside it.
- No version change. Consumer projects get the playbook's new sentence with their next `novadev deploy`. Not merged yet.
