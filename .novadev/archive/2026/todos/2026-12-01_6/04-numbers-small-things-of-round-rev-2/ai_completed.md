# ai_completed — numbers-small-things-of-round-rev-2

**Date:** 2026-12-02
**Feature:** FEAT-0025, FEAT-0005
**Commits:** 1cafc18

## Prompt
The tester of round rev 2, three small things: a dry run of `clashes` quotes an `unsure` line of a later renumbering as it was before the earlier one; a deleted worktree that was on a detached HEAD is not looked at when a number is given out; a feature id held twice is said by two PROBLEM lines once the default branch is merged in.

## What I did
- **The dry run.** `renumberClashes` carries one text of the tree through its renumberings on a dry run (each used to read the files again, unchanged). Every path and every quoted line is now what the real run answers.
- **The detached worktree.** `otherPlaces` (`src/numbers.ts`): a worktree whose folder is gone and that has no branch is asked through its commit, which git still names.
- **One line per clash.** The numbers audit answers which feature ids it named as a PROBLEM; `sync` and `doctor` leave the "duplicate id" line of the link audit out for those (`withoutDuplicateIds`). Alone — on the default branch, after a clash was merged — that line now names the command: `novadev renumber feature <folder>`.

## Placement
- `withoutDuplicateIds`: `src/numbers.ts`, beside `auditNumbers`, which knows what it said. Not on a hub.
- The rest: where the behaviour already was.

## Verification
- `tests/renumber.test.ts`, new test "with the default branch merged in first, the dry run still says every path and quotes every line as the real run does": the whole `renumbered` of the dry run equals the real run's.
- `tests/numbers.test.ts`: new test "a deleted worktree that was on a detached HEAD …"; the merged-in test asserts no "duplicate id" in `sync --check` and `doctor`, and "2 problem(s)".
- `tests/renumber.test.ts`: the "duplicate id" line whole, with its command.
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.
