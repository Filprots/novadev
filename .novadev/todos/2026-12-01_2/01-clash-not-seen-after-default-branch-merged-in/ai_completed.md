# ai_completed — clash-not-seen-after-default-branch-merged-in

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester of round FEAT-0025-unique-numbers-and-renumber (rev 1): after the default branch is merged into a task branch, a number held twice is no longer seen — the gate passes, `renumber clashes` finds nothing, and `novadev worktree merge` lands it.

## What I did
- Cause, confirmed: `numberClashes` took a number that existed at the merge base for a renamed folder. Once the default branch is merged in, the merge base is its tip, so the other owner's folder is "at the merge base" and the clash read as a rename.
- The exemption now holds only while this checkout does not hold the other owner too. With both in the checkout it is the clash itself (`src/numbers.ts`).
- `auditNumbers` says such a pair once, as the problem, and no longer also as "share the number".

## Placement
nothing new placed — two conditions in `numberClashes`, one in `auditNumbers` (`src/numbers.ts`).

## Verification
- `tests/numbers.test.ts`, new test "merging the default branch into the task branch does not hide the clash": a real `git merge main` in the worktree, then `numberClashes`, `sync --check` (exit 1, both PROBLEM lines, no "share the number"), `renumber clashes`, and a clean check after it. It fails on the code the tester tested.
- The tester's own reproduction, with its tools (`tests/tools/copy-project.sh`, `make-clash.sh`): after `git merge main` in beta, `sync --check` exits 1 with the two PROBLEM lines; `renumber clashes --dry-run` lists both; on main, `novadev worktree merge beta --yes` answers "the checks failed on the merged result — nothing merged".
- Full suite in a memory box: 852 pass, 0 fail, 45 files.

## Notes
A branch that adds a third todo with a number two todos of the default branch already share is now a PROBLEM too (it was a NEXT ACTION): `tests/numbers.test.ts` says so.
