# ai_completed — free-number-misses-branch-of-a-deleted-worktree

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester: a worktree whose folder was deleted without `git worktree prune` hides its branch from the allocation — `features --new` gives its id out again.

## What I did
- `otherPlaces` (`src/numbers.ts`) counted every branch git lists as checked out, and skipped the worktree when its folder was gone: nobody answered for that branch. Now only a branch whose checkout was really read is left out of the `git ls-tree` pass.

## Placement
nothing new placed — one set in `otherPlaces`.

## Verification
- `tests/numbers.test.ts`, new test "a worktree whose folder was deleted does not hide its branch": FEAT-0001 committed in a worktree, its folder removed with `rm -rf`, and the main checkout gets FEAT-0002. It fails on the code the tester tested.
- Full suite in a memory box: 852 pass, 0 fail, 45 files.
