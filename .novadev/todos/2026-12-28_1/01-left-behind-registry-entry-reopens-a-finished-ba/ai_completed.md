# ai_completed — left-behind-registry-entry-reopens-a-finished-batch

**Date:** 2026-12-28
**Feature:** none — a fix of the lock registry, no new capability

## What I did
- `src/registry.ts`: `leftBehind` — an entry holds nothing when its worktree is there without its working.md and every todo it
  covers is recorded in this checkout. `locksElsewhere` leaves such entries out, so status, sync and archive agree.
- `pruneLeftBehind`: the worktree an entry names drops it at its next sync (`sweepBatches`). `sync --check` writes nothing.
- An abandoned lock keeps its working.md, so it still holds its batch.

## Placement
- `leftBehind` and `pruneLeftBehind` → `src/registry.ts`, beside `pruneGone` (the registry owns its entries). No hub.

## Verification
- Three new tests in `tests/worktree-locks.test.ts`; two of them failed before the fix. That file: 20 of 20.
- Full suite: 916 of 917. The one failure was the 5-second limit on a busy machine ("the urgent worktree overtakes queued
  normal ones"); that file with a 60-second limit: 11 of 11, on master and on this branch.
- The reported case on a real clone, in a fresh worktree of its main: 0.18.0 deletes the completed.md, this branch leaves
  `git status` clean.

## Notes
- No version change. Not merged yet: the owner decides.
