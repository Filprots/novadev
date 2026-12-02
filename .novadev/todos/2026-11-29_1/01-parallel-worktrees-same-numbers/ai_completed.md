# ai_completed — parallel-worktrees-same-numbers

**Date:** 2026-12-01
**Feature:** FEAT-0025, FEAT-0005, FEAT-0002, FEAT-0009
**Commits:** a77afb0

## Prompt
Parallel worktrees give the same number to different features and to different same-day todos; nothing warns before the merge and nothing renumbers. Filipp, 2026-11-29: "File a todo in novadev to fix the issue with name overlaps" — on the lead's finding in <another project>: three worktrees each made `FEAT-0001`, and there was no command to renumber. The brief left the choice between four directions to the owner and the builder.

## What I did
- **Prevent** — `src/numbers.ts` (new). `otherPlaces` reads what every other place of the clone holds: the checkout of each other worktree (folders on disk, committed or not), each local branch no worktree has checked out, and the tip of the default branch (`git ls-tree`). `freeFeatureId`, `freeBatchName` and `freeTodoNumber` are one past the highest over all of them. `novadev features --new`, `novadev new` and `novadev file-todo` use them; `nextFeatureId` (lib.ts) and the two copies of the batch-name rule (new.ts, todo-filing.ts) are gone. A todo's number in a reused batch is now one past the highest, not a count of the folders.
- **Warn** — `numberClashes` and `auditNumbers`, called by `novadev sync` and `novadev doctor`. On a task branch, a feature id, a batch name or a todo number that the default branch gave to something else is a PROBLEM (`sync --check` and the worktree gate fail). The same against a sibling worktree or branch is a NEXT ACTION on both sides. Two todos of one open batch with one number are a NEXT ACTION. Not a clash: a number that existed where the branch left the default branch (a renamed folder); a sibling that only carries the default branch's folder; two todos that are both on the default branch already (said there, once).
- **Renumber** — `src/renumber.ts` (new), `novadev renumber feature|batch|todo|clashes [--to …] [--by <actor>] [--dry-run]`. It moves the folders (a feature's test task and its archived rounds too), rewrites every text file under `.novadev/` at token boundaries, carries this worktree's locks in the registry, and answers JSON: `moved`, `rewritten`, `unsure`, `outside`, `recorded`, `next`. `--by` records an "update" for every concept whose text changed. `clashes` cures every clash with the default branch in one run and answers the sibling ones under `left`.
- `src/knowledge.ts`: a feature folder that moved to another id is read as renumbered, not deleted; `sync` asks for its log entry until one is recorded.
- `src/git.ts`: four read-only questions (`localBranches`, `foldersAtRef`, `mergeBase`, `filesMentioning`).
- Docs: README (*Numbers in parallel worktrees, and `novadev renumber`*, the upgrade note), `templates/skills/novadev-work.md` (phases 7 and 10), `templates/readmes/todos.md`, the CLI help. `novadev deploy` here refreshed the copies.
- No version bump: still 0.18.0, no layout change.

## Placement
- Who holds a number, the next free one, the clashes: `src/numbers.ts`, new, 295 lines. It is a module of its own because three callers need the same view (allocation, the audit, renumber). Not on a hub: `src/lib.ts`, the one hub-like file, shrank (1,080 → 1,070: `nextFeatureId` left it).
- The renumbering: `src/renumber.ts`, new, 533 lines — the command and its mechanics together, as `work.ts` does.
- The git questions: `src/git.ts`, their shared home (446 → 476).
- "Renumbered, not deleted": `src/knowledge.ts`, in `unrecordedChanges` where the deleted-concept check is (1,350 → 1,379).
- Wiring: `src/sync.ts` (381 → 385), `src/doctor.ts` (315 → 320), `src/features.ts` (263 → 265); `src/new.ts` (44 → 34) and `src/todo-filing.ts` (313 → 296) got smaller.

## Verification
- `tests/numbers.test.ts` (new, 16 tests) and `tests/renumber.test.ts` (new, 18 tests): the real CLI on fixture projects with real git worktrees, branches and one real merge. 3 new tests in `tests/docs.test.ts`.
- Full suite in a memory box, run again after the last change of `src/numbers.ts`: 847 pass, 0 fail, 45 files, 154 s.
- Read-only on real projects, the live CLI against this worktree's: `status`, `todo list`, `file-todo plan`, `features` are the same in IRRIS `_ecosystem` and in the IRRISketch main checkout (38 worktrees); `doctor` there differs by two new notes — two real batches where two todos share a number. `file-todo plan` there takes 0.33 s instead of 0.05 s.
- The audit alone, read-only, in every worktree of the IRRISketch clone: 2 problems (worktrees `<worktree 1>` and `<worktree 2>`: each has a todo number that `main` gave to another todo) and 2 notes on `main`; about 0.3 s per worktree. The first run of it printed 84 notes: a clash with `main` was repeated for every sibling that carries `main`'s folder. That is fixed and tested.
- Not shown by my tests, handed to a tester (round `FEAT-0025-unique-numbers-and-renumber`): a renumbering of a real project tree; the flow with `novadev worktree create`, held locks, the gate and real merges; the cost in a clone with many worktrees.

## Decisions
- The owner's answer in the question round of 2026-12-01: "Prevent, warn and renumber everything including batches and todos in one run!" — so all four directions of the brief are in this todo, and `renumber clashes` does every clash in one run.
- Numbers are found by looking, not kept in a counter (memory `numbers-by-looking-not-by-a-counter`): a counter would be a second truth beside the folders.
- Only a clash with the default branch fails the gate. Against a sibling it is a NEXT ACTION: either side may renumber, and a gate failing on both would stop both.
- Two todos with one number in a batch are a NEXT ACTION, not a problem: thph-consumer-test and IRRISketch already have such batches, and a problem would stop their `sync` after an upgrade.
- With two owners of a number in one checkout, `renumber` rewrites only what is certain and lists the rest as `unsure`. Turned down: attributing by git history (which side of a merge a line came from) — much code for a state the gate now prevents.
- `--by` is an option, not required: without it the command changes no stamp, and `sync` lists what is left to record.
- Turned down: remote branches when a number is given out (a clone can have hundreds; the audit after a fetch covers them), and a lock around "look, then make the folder" (two allocations in the same instant can still clash; the audit catches it).

## Notes
- After this is live, `sync --check` fails in the two IRRISketch worktrees named above until `novadev renumber clashes` is run there. That is the point of the change, and it is new for them.
- `2026-11-29_1/02-second-test-round-on-a-task-branch` was built in parallel on branch `second-test-round`. Both branches change the README's upgrade notes, the test count in the wiki and `src/git.ts`: the second one to land needs the default branch merged into it first.
- `2026-11-12_1/05-file-todo-new-batch` (`--new-batch`) takes its batch name from `freeBatchName` now.
