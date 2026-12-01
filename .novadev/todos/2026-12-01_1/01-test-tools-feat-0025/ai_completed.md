# ai_completed — test-tools-feat-0025

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** c0900b9

## Prompt
The test plan of round `FEAT-0025-unique-numbers-and-renumber` names tools that are missing, for the tester to build: a script that makes the throw-away copy of a real project and its worktrees; a checker that proves a renumbering is complete; a timer for scenario 5.

## What I did
Five small tools in `tests/tools/` (a new folder beside the tests; `bun test` does not run them). Each prints its usage without arguments. No change under `src/` or `bin/`.

- `copy-project.sh <source checkout> <new folder> [--worktrees N] [--branches M] [--keep-default]` — `git clone --no-hardlinks`, removes the remote, makes and checks out `main`, a test identity, `novadev deploy` of this checkout's CLI. `--worktrees` and `--branches` add plain git worktrees and parked branches (scenario 5).
- `make-clash.sh <copy> [<actor>]` — the clash two clones would make (scenarios 3 and 4): `alpha` made by novadev and merged into `main`; `beta` made by hand with the same feature id, batch name and todo number, plus a test task.
- `renumber-check.ts baseline|check` — compares the tree after a renumbering with HEAD by its own token rules, and what `sync --check`, `doctor`, `links`, `status`, `todo list --json` and `features` say with a baseline. It knows the two-owner case: a bare number may stay, the other owner's own folders are left out.
- `time-commands.ts <folder> <another CLI> [runs]` — the timer: `sync --check`, `doctor`, `file-todo plan` with two CLIs in turns, medians and the difference.
- `audit-numbers.ts <checkout>` — `auditNumbers` in every worktree of a clone, read-only (the builder's scratch script, kept, with every line printed in full).

Documented in the wiki's workflows page (*Test → Tools for a tester's round*) and in the memory `a-clone-of-a-worktree-has-the-wrong-default-branch`.

## Placement
- `tests/tools/copy-project.sh` 56 lines, `make-clash.sh` 65, `renumber-check.ts` 215, `time-commands.ts` 44, `audit-numbers.ts` 32 — all new, 412 lines. Owner: the folder `tests/tools/`, the tester's side of the tests. Not on a hub: none of it is code of the CLI, and nothing under `src/` imports it (`audit-numbers.ts` imports `src/numbers.ts` and `src/git.ts`; the others only run the CLI).

## Verification
- Every tool was used in the round, on throw-away copies under the session's scratch folder: 11 copies of this repository and one of a large real project.
- `renumber-check.ts` was tested against itself: on a copy with five planted faults (a stray old mention, an edited line, a file changed outside `.novadev/`, a commit row cut from a `work.md`, a changed longer number) it failed or listed each; on the same copy without them it passed every check. Again after its last change: three planted faults, each a FAIL.
- `bun test` was not run again: nothing under `src/` changed, and `bun test` does not pick up `tests/tools/` (no `*.test.ts` there).

## Decisions
- The tools live in `tests/tools/`, not in `tests/helpers.ts`: the helpers build fixtures in memory for `bun test`; these drive the CLI on a copy of a real tree, from a shell.
- The copy tool removes the remote instead of setting `"defaultBranch"` in the copy's `novadev.json`: the copy's files stay as the source's, and the copy can never push.
- `renumber-check.ts` has its own token rules and does not import `src/renumber.ts`: a checker that used the code under test would agree with its mistakes.
- What differs beyond the number (stamps, log entries) is printed to be read, not failed: both are right after `--by`. That is how the stale and drifted pages were seen — the baseline comparison failed on them.
- The check takes about 45 s on a tree of 8,000 files (one `git show` per file). Left so: it runs once per renumbering.

## Notes
- Built for the round that gates `2026-11-29_1/01-parallel-worktrees-same-numbers`; its findings are in that todo's `ai_confirmed.md`.
- `renumber-check.ts check` runs `novadev sync` in the copy (it writes what sync writes). Never point it at a real project.
