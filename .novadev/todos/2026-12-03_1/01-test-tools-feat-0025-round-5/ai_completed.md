# ai_completed — test-tools-feat-0025-round-5

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 587b6bb

## Prompt
The test plan of round rev 5 of `FEAT-0025-unique-numbers-and-renumber`: several cases of `lock-cases.sh` and `archived-batch-cases.sh` print what rev 4 answered; the refusals that changed on purpose are named in the plan's **Tools** — bring the tools up to date.

## What I did
Five tools changed in `tests/tools/`. No change under `src/` or `bin/`.

- `lock-cases.sh` — reads the refusals of rev 5: "refused (another worktree shows it)", "… , in work there", "refused (moved on the default branch: merge it in)"; before this, rev 5's answers printed as "error" or "left ()". `main-shared` also says what the stale worktree answers BEFORE it syncs (`doctor`, `renumber todo` on the todo main renumbered), and takes `OWN=1` (the stale worktree first gets, by hand, a todo of its own with the number main gave away). `clone` goes on: `work stop <batch> --take` in the clone, then `renumber batch`. New cases (19 → 27): `batch-twin-held`, `batch-own-lock`, `batch-added-elsewhere` (`renumber batch` on main and the locks), `parked-exception` (the exception that stays: a branch nobody has checked out), `exception-way-on` (the refusal's way on followed literally), `take-start-alone`, `take-stop-alone` (a file lock with no other checkout: both ways), `main-shared-feature` (main cures two features with one id; what a stale worktree says, and what doing it does).
- `archived-batch-cases.sh` — new cases `same-folder-two` (two todos, one with an archived folder name, records and a spark, cured after the merge, `renumber-check.ts`) and `same-folder-held` (the stale carrier has a todo in work: every way out); `stale-renumbered`, `stale-removed`, `renamed-on-main` say what the stale worktree answers before it syncs and take `OWN=1`; `file-in-shared` follows its PROBLEM line to the merge; the actor comes from `ACTOR`; a fixture record no longer ends in a space (the gate's `git diff --check` refused it); the CONFLICT shown is git's line, not the PROBLEM line that quotes the word.
- `make-clash.sh --same-folder` — beta's todo gets alpha's folder name, and a spark names the shared full ref; `clash-to-merge.sh --archive-day` knows that shape; both take `ACTOR`.
- `copy-project.sh --branch-worktrees --sparse` — every branch of the source becomes a branch of the copy with a worktree on it (committed state only), and with `--sparse` only the folders the numbers audit reads are checked out: a copy of a large real clone, on which the default branch can follow its own NEXT ACTION while every stale worktree is audited.

Documented in the wiki's workflows page (*Test → Tools for a tester's round*).

## Placement
- `tests/tools/lock-cases.sh` 274 → 388 lines; `tests/tools/archived-batch-cases.sh` 185 → 269; `tests/tools/copy-project.sh` 56 → 90; `tests/tools/make-clash.sh` 120 → 130; `tests/tools/clash-to-merge.sh` 154 → 155. Owner: the folder `tests/tools/`, the tester's side of the tests. Not on a hub: no code of the CLI, nothing under `src/` imports it.
- The new cases sit in the two case tools by the question they ask (locks and "another place has it" in `lock-cases.sh`, an archived batch in `archived-batch-cases.sh`); `main-shared-feature` beside `main-shared`, its todo twin. A large clone's copy is an option of `copy-project.sh`, not a new tool: it is the same copy with more worktrees.

## Verification
- Every case named above was run in this round, most of them twice, and its one line was checked against its log before a result was written (the round's evidence quotes both). Three slips of the tools were found that way and fixed before the results: `batch-own-lock` counted `working.md` after `work stop` had removed it; `file-in-shared`'s fixture record had a trailing space, so the gate refused the merge for whitespace; the old `grep CONFLICT` caught the PROBLEM line that now quotes "CONFLICT (file location)".
- `copy-project.sh --branch-worktrees --sparse` on the large real clone (read only; 39 worktrees, 4.6 GB under /var/tmp, 29 s): the audit of the copy said what the audit of the real clone says (2 problems, 2 actions).
- `bun test`, the whole suite in a memory box with the tools as they were committed: 893 pass, 1 fail, 46 files, 184 s. The one failure is in `tests/claims-and-queue.test.ts` ("one merge at a time …"): git could not create `.git/logs/refs/heads/master` in the test's temp repo, while the machine was loaded by other work (load about 24). It passed three times out of three when run alone; no tool of `tests/tools/` is run by the suite.

## Decisions
- The case tools still print what happened and do not fail a case: several cases are open findings.
- `OWN=1` is an environment switch, not a second set of cases: it is the same history with one more todo, and the line says so.

## Notes
- Built for round rev 5, which gates `2026-12-02_5/01` … `06`; its review is in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).
- The case tools run writing commands in the copies they make: never point them at a real project. `audit-numbers.ts` and `numbers-crosscheck.ts` are read-only and may be; `copy-project.sh` only clones the source.
- Follows `2026-12-02_4/01-test-tools-feat-0025-round-4`.
