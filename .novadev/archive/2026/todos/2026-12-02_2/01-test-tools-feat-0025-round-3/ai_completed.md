# ai_completed — test-tools-feat-0025-round-3

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 7d8d856

## Prompt
The test plan of round rev 3 of `FEAT-0025-unique-numbers-and-renumber` says about the tools: "TO BRING UP TO DATE, by you: `renumber-check.ts` expects 'every changed line under `read`, up to 40' and no `read` from a batch or a todo. Now a batch and a todo answer `read`, every changed page is named, and an entry with line 0 says how many more lines of a page changed. The wiki's paragraph about the tool says the old rule too."

## What I did
Three tools changed and two added in `tests/tools/`. No change under `src/` or `bin/`.

- `renumber-check.ts` — check 10 rewritten for the `read` of rev 3, the same for a feature, a batch and a todo: every entry with a line number is on disk and changed; EVERY changed authored knowledge page is named, by its first changed lines in order; a page with more changed lines has exactly one `line: 0` entry, "… and N more changed line(s) in this page", with N right; at most 40 lines carry a number (one per page when more than 40 pages changed); the limit is spent page by page and spent whole before any page says "more"; a renumbering that changed knowledge lines must have the key. With several renumberings in one answer, where a changed line cannot be given to one of them from the disk alone: every changed page named by one of them, the listed and counted lines together cover what changed. Knowledge files that are `.txt`, `.json` or `.yaml` count too.
- `make-clash.sh` — `--shared-batch`: `main` first gets an open batch of today, so alpha's todo lands in a batch both sides share and the clash is a todo NUMBER on any tree (on a copy of today's tree there was no open batch, and the clash was a batch name). `--archived`: after alpha's merge `main` records what is open in that batch and archives it, so the other owner of the number is in the default branch's archive.
- `clash-to-merge.sh` (new) — after `make-clash.sh`: the check, `doctor` and the gate in `beta`; `novadev worktree merge` and the merge queue from `main`, and whether main's tip moved; the cure (`renumber clashes` dry run, real run, `compare`, the archive's diff, `sync`, the checker with a baseline); then the gate and the merge. `--merge-main-first` is the other order by hand; `--no-merge-attempt` keeps the worktree as it was until the cure (`novadev worktree merge` merges `main` into it first); `--no-cure` stops after the attempt.
- `lock-cases.sh` (new) — `novadev renumber todo` against the lock of a todo in work: ten cases, each in a fresh copy, one line each, the whole output per case in a log. About 8 s for all ten.
- `numbers-crosscheck.ts` — two more rules: a batch name that is in `todos/` AND in the archive of one checkout; two batches of one name (here and on the default branch) that share no todo folder and no todo number.

Documented in the wiki's workflows page (*Test → Tools for a tester's round*) and in the new memory `worktree-merge-merges-the-default-branch-in-first`; the memory `this-archive-names-the-clash-fixture` has this round's numbers.

## Placement
- `tests/tools/renumber-check.ts` 388 → 464 lines; `tests/tools/make-clash.sh` 93 → 120; `tests/tools/numbers-crosscheck.ts` 101 → 114; `tests/tools/clash-to-merge.sh` new, 110; `tests/tools/lock-cases.sh` new, 124. Owner: the folder `tests/tools/`, the tester's side of the tests. Not on a hub: none of it is code of the CLI, nothing under `src/` imports it, and the checker and the cross-check import nothing of `src/` (they keep their own rules on purpose). The two shell tools call the CLI as a command.

## Verification
- `renumber-check.ts`, the new check against six planted faults on a real run (45 changed lines in one page, 6 pages): the count of the `line: 0` entry changed, a page taken out of `read`, the first listed line taken out, a 41st numbered line, the `line: 0` entry taken out, a page changed by hand after the run — a FAIL that names the fault for each; "every check passed" without them. Evidence: the round's `scenario-2-s2-evidence.txt`, part s2-04.
- Used on 5 runs of scenario 3, 1 of scenario 4, 3 of scenario 2 on copies of this repository, and 2 on a copy of a large real project (8,058 files: 39 s per check, every check passed).
- `make-clash.sh`: each new option built the clash it names — four copies, the PROBLEM lines of `sync --check` in `beta` read for each, and the archived batch seen on `main`.
- `clash-to-merge.sh`: run on a todo-number clash in order B through the cure to the merge ("every check passed", `main` holds 02-alpha-work and 03-beta-work), and with `--no-cure` on an archived owner ("SOMETHING LANDED": the finding of `2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m`).
- `lock-cases.sh`: all ten cases run twice; its lines agree with what I had seen by hand in scenario 6 (five refused or kept, four "in work on main: 2", the dead worktree's lock).
- `numbers-crosscheck.ts`: the new rules print the two batches of one name on the copies of that finding, where the audit says nothing, and print nothing on the real clone with 45 worktrees (its four distinct duplicates are the four the audit names).
- `bun test`, the whole suite in a memory box after the tools' commit: see the round's close in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`).

## Decisions
- The checker does not import `READ_LISTED` or anything else from `src/renumber.ts`: its own constant and its own token rules, so a wrong rule in the code is not checked by the same wrong rule.
- With several renumberings in one answer the exact per-page count is not checked: the disk shows the sum of their changes, not whose line is whose.
- `lock-cases.sh` prints what happened and does not fail a case: four of its cases are open findings, and whether "in work twice" is a defect there is the owner's decision (`2026-12-02_3/02-renumber-then-lock-puts-one-todo-in-work-twice`).
- `--shared-batch` and `--new-batch` together are refused: they ask for opposite things.

## Notes
- Built for the round that gates the five todos of batch `2026-12-01_6` and `2026-12-01_4/01-sync-held-heading-says-the-whole-grace-period`.
- `renumber-check.ts check`, `clash-to-merge.sh` and `lock-cases.sh` run writing commands (`novadev sync`, merges) in the copy: never point them at a real project. `numbers-crosscheck.ts` and `audit-numbers.ts` are read-only and may be.
- Follows `2026-12-01_5/01-test-tools-feat-0025-round-2` (the tools of round rev 2).
