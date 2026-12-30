# ai_completed — ask-again-after-a-blocked-result

**Date:** 2026-12-30
**Feature:** FEAT-0010 (recording test results)

## What I did
- `blocked` is read as a verdict, and `test-result escalate` accepts such a scenario on the same plan: the test never started, so there is no
  verdict to keep. The old result stays on file; an ask that is still open is not asked twice. README and the tester's playbook say the rule.

## Verification
- A new test in `tests/tester-testing.test.ts`, seen red on the old code. Full suite in three parts: 924 of 924.

## Notes
No version change. Consumer projects get the playbook's new sentence with their next `novadev deploy`.
