# ai_completed — worktree-gate-shows-the-end-of-the-failed-check

**Date:** 2026-12-02
**Feature:** FEAT-0019
**Commits:** 1cafc18

## Prompt
The tester of round rev 2: when `novadev worktree gate` fails on `novadev sync --check`, it prints the last lines of the check — a list of what is waiting and a count — not the PROBLEM lines that made it fail. The merge queue keeps even less.

## What I did
- `failedExcerpt` (`src/worktree.ts`): a failed check is quoted by the lines that name what is wrong (`✗ …`, ten at most, then "… and N more") and after them by its last five lines. A check that marks nothing is quoted by its end, as before.
- The queue's reason keeps the first such line beside the name of the check.

## Placement
- `failedExcerpt` and `failedInOneLine`: `src/worktree.ts`, beside `gateWorktree`, their only caller.

## Verification
- `tests/worktree.test.ts`, new group: `failedExcerpt` on three outputs (whole answers); a worktree from `novadev worktree create` with one broken link and eight open todos — `worktree gate` prints the PROBLEM line first, and after `worktree queue run` the queue's list holds it.
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.
