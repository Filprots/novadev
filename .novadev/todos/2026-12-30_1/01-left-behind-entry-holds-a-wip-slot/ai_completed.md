# ai_completed — left-behind-entry-holds-a-wip-slot

**Date:** 2026-12-30
**Feature:** FEAT-0014 (the work lock)

## What I did
- `leftBehind` (src/registry.ts): an entry whose worktree holds no working.md is left behind when every todo it covers is out of the builder's
  hands (it waits for its tester, its review or its merge, or it is finished), in this checkout or in the worktree the entry names, archived
  there included. It holds neither the batch nor a slot of the limit; the worktree it names removes it at its next sync.
- `novadev work stop` releases an entry whose working.md is gone, in the worktree the entry names only, and says so (`leftover`).

## Verification
- Three new tests in `tests/worktree-locks.test.ts`; two seen red on the old code, the third keeps the old rule (no record: it still holds).
- Full suite in three parts: 924 of 924.

## Notes
No version change.
