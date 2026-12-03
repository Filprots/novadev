# ai_completed — a-worktree-that-added-nothing-is-called-a-clash

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: after the default branch renumbers a todo, renames a batch, or archives a batch it changed, every worktree that still carries the old name gets a PROBLEM, and is told to renumber it — a third name, and then a merge conflict.

## What I did
- The same root as todo 01, one rule (`src/numbers.ts`, `numberClashes`): a feature folder or a todo folder that was there, under the very same name, where the branch left the default branch was not made on this branch. It is no clash: if the default branch renamed, renumbered or archived it since, the merge moves it here too. That covers the four shapes of the brief.
- `auditNumbers`: two todos of one batch with one number are not a NEXT ACTION in a branch that did not make the pair (both were at the merge base): the default branch cures it, and the merge brings the cure. Before, the stale worktree was told to renumber one of them.
- `movedOnDefault` (new, `src/numbers.ts`): a batch or todo that was in `todos/` at the merge base and is no longer in the default branch's `todos/` under that name. On a task branch `renumber todo` and `renumber batch` refuse it, and say to merge the default branch in (git moves it). The older refusal for an archived batch is now this one, with the word "archived" or "renamed or removed".

## Placement
- `movedOnDefault`: `src/numbers.ts`, beside `partedAt`, which it uses. Not on a hub.

## Verification
- `tests/numbers.test.ts`, "a worktree that added nothing is no clash after the default branch renumbers a todo, renames a batch, or archives one it changed": shape 1 (main cures two todos of one number; the worktree: check exit 0, no PROBLEM and no "share the number", `clashes` says nothing, `renumber todo` refused with the line whole, `git merge main` moves the folder), shape 2 (a renumbered todo, then the batch archived), shape 4 (main renames a batch whose name its archive has; `renumber batch` refused with the line whole). Shape 3 (a todo removed, then archived) is the same rule as shape 2. It fails on 5c2cad5.
- Read-only on the large real clone (48 worktrees): the same 2 problems and 2 actions as before this change, so no stale worktree gains or loses a report today.
