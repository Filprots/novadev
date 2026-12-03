# ai_completed — test-tools-feat-0025-round-4

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 08f8606

## Prompt
The test plan of round rev 4 of `FEAT-0025-unique-numbers-and-renumber` says about the tools: "TO BRING UP TO DATE, by you: `lock-cases.sh` and `renumber-check.ts` were written for the answers of rev 3 — several cases are refused now, and `renumber batch` has a second path (two batches of one name in one checkout: only what is certain follows, the rest is under `unsure`)."

## What I did
Three tools changed and one added in `tests/tools/`. No change under `src/` or `bin/`.

- `lock-cases.sh` — brought up to date and extended, 10 → 19 cases. An answer is now a word with the reason of a refusal ("refused (one todo: the default branch has it)", "refused (a lock that is only a file)", "left (in work elsewhere)", …), read off the refusal's own sentence; rev 3's version called every refusal it did not know an "error". The three cases rev 4 refuses (`then-start`, `sibling`, `parked-branch`) ask on a dry run, by folder and by number; `paused-travels` asks main and a new worktree. New: `exception`, `exception-window`, `exception-held` (a todo whose number really is held twice while a second worktree of the same branch carries it — the clean flow to the merge, work started on both names, the todo in work before the renumbering), `exception-batch`, `exception-batch-held` (the same for a batch name), `main-shared` (main renumbers one of two todos merged with one number: what three worktrees say before and after their sync, and what happens to one that does what its line says), `take-start`, `take-stop` (the two ways out of a file lock), `clone` (a `git clone` of a copy with three committed locks).
- `archived-batch-cases.sh` (new) — a batch the default branch has archived, nine cases, each in a fresh copy, one line each, the whole output per case in a log: `two-todos` (the plan's step 4, with records, a spark and a test task that name both batches' todos, checked by `renumber-check.ts`), `same-folder` and `same-folder-cure` (a second batch of the same name whose todo has the folder name of an archived one), `stale`, `stale-renumbered`, `stale-removed`, `renamed-on-main` (worktrees that added nothing), `branch-archives`, `file-in-shared`.
- `clash-to-merge.sh` — three options: `--queue-only` (no `novadev worktree merge` at all: the queue before the cure and after it), `--cure-batch <batch>` (`renumber batch` instead of `renumber clashes`), `--archive-day` (after the landing, on main: `doctor`, the batch's `completed.md` set back, `novadev sync`, and whether the batch the fixture archived is byte for byte what it was).
- `renumber-check.ts` — check 11, for a batch renamed while the archive of the same checkout has a batch of the old name: no file of the archived batch changed or is gone; inside the renamed batch the old name is left only in a ref to a todo of the archived batch; outside both no full ref to one of its todos and no short ref of a number only it has keeps the old name, and every other line that still names it is under `unsure`; no ref to a todo only the archived batch has got the new name. Checks 2, 3 and 9 know that such a line may change in some of its mentions only, and check 7 counts the two new PROBLEM lines as "held twice".

Documented in the wiki's workflows page (*Test → Tools for a tester's round*) and in the new memory `the-same-folder-name-is-not-the-same-todo`.

## Placement
- `tests/tools/lock-cases.sh` 124 → 274 lines; `tests/tools/archived-batch-cases.sh` new, 185; `tests/tools/clash-to-merge.sh` 110 → 154; `tests/tools/renumber-check.ts` 464 → 546. Owner: the folder `tests/tools/`, the tester's side of the tests. Not on a hub: none of it is code of the CLI, nothing under `src/` imports it, and the checker keeps its own token rules on purpose. The shell tools call the CLI as a command.
- `archived-batch-cases.sh` is a file of its own, not more options of `make-clash.sh`: its cases each need another history (a worktree made before the batch exists, main changing the batch before it archives it), and one line per case is what the next round reads first.

## Verification
- `lock-cases.sh`: all 19 cases run twice (26 s each time), and single cases again after each change; its lines agree with what the logs hold — I read the refusal sentences of nine cases and `novadev status` of four in the logs. One line of the tool itself was wrong at first (it took "in worktree" for a word about a lock) and was corrected before the result was written.
- `archived-batch-cases.sh`: all nine cases run twice (30 s). Two faults of the tool were found by reading its logs and corrected before any result was written: the fixture of `same-folder` first deleted the shared batch on the branch (git then refused the merge for another reason — the case now makes the worktree before the batch exists), and the count of changed archive files used a pathspec that matched nothing. `same-folder` agrees with the same case built by hand (the round's part s1-10).
- `renumber-check.ts`, check 11: "every check passed" on five runs with different folder names — `two-todos` twice, scenario 2 on main, and both shapes of scenario 1 once more with the tool as committed — and in `two-todos` I read the rewritten files myself (the eight runs of scenario 1's parts s1-01 to s1-08 were checked by the checker as it was before check 11); the same-folder case, where a file of the archived batch does change, is seen by the tool's own line of `archived-batch-cases.sh same-folder-cure` and by `git diff`. The checks of rev 3 still pass on the five runs of scenario 5.
- `clash-to-merge.sh`: the three options used on six copies of scenario 1 (parts s1-04 to s1-08).
- `bun test`, the whole suite in a memory box with the tools as committed: 887 pass, 0 fail, 46 files, 130 s.

## Decisions
- `lock-cases.sh` and `archived-batch-cases.sh` print what happened and do not fail a case: several of their cases are open findings or the owner's decisions.
- The reason of a refusal is read off its sentence (seven patterns). A refusal the tool does not know is printed as "error" — the sign to read the log and to teach the tool the new sentence.

## Notes
- Built for the round that gates `2026-12-02_3/01`, `02` and `03`; its review is in `2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m` (`ai_confirmed.md`).
- All four tools run writing commands in the copies they make: never point them at a real project. `audit-numbers.ts` and `numbers-crosscheck.ts` are read-only and may be.
- Follows `2026-12-02_2/01-test-tools-feat-0025-round-3` (the tools of round rev 3).
