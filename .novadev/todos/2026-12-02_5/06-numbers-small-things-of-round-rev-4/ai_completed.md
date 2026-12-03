# ai_completed — numbers-small-things-of-round-rev-4

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: five small things — advice that did not lead on, one clash in two `doctor` lines, a stale "merge first", two refusals that contradicted each other, and a git conflict the "merge first" line did not foresee.

## What I did
1. The refusal for a lock that is only a file offers "resume it here" only where resuming leads to the renumbering. While another worktree shows the todo (or the batch), it says to end it (`work stop … --take`), and why.
2. `novadev doctor` says a clash with a batch in the default branch's archive once: its own "already exists — this name is taken" line is dropped when the numbers audit names that batch (`auditNumbers` answers `archivedBatches`).
3. "Merge the default branch in first" is no longer said after that merge (todo 01's rule). A batch name held twice is "one name with two batches" in the PROBLEM line, not "one number with two owners".
4. The two refusals: the order of the checks in `renumberTodo` is now — moved on the default branch; the default branch has it; another worktree shows it; the locks; a branch-only carrier. Each place now gives the same way on (todo 05). "A todo both hold clashes with nothing" is said only where it is true: when the default branch has the same todo.
5. When the branch added a FILE to a todo the default branch archived, the "merge first" line names the file(s) (new `filesAddedSince`, `src/git.ts`), says git stops on them ("CONFLICT (file location)"), and to move them into the same todo in the archive, then commit the merge.

## Placement
- `filesAddedSince`: `src/git.ts`, with the other read-only questions.

## Verification
- (1) `tests/renumber.test.ts`, "a lock that is only a file …": with two worktrees only the end is offered (line whole); with the worktrees removed, both ways. (2) and (3): the test of todo 01 (`doctor` has the audit line and not the other; no "merge first" after the merge); the batch line whole in "a batch made on both sides is told once …". (4) the tests of todo 05. (5) `tests/numbers.test.ts`, "a file this branch added to a todo the default branch archived …", the line whole. All fail on 5c2cad5.
