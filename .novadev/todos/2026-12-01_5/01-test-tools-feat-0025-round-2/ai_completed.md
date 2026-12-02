# ai_completed — test-tools-feat-0025-round-2

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 3c3736d, 1a9d662, 565022a

## Prompt
The test plan of round rev 2 of `FEAT-0025-unique-numbers-and-renumber` says about the tools: "MISSING, for you to judge: `renumber-check.ts` was written for the answer of rev 1 — it may not know the key `read`, nor that a line under `unsure` is now also a line that was LEFT because it is older than the thing renumbered. Extend it where it reports such a line as a defect."

## What I did
Three tools changed or added in `tests/tools/`. No change under `src/` or `bin/`.

- `renumber-check.ts` (3c3736d, 1a9d662):
  - new checks — 8: the stamps (`generated`, `verified`, `stale_after`) of every concept that is not under `recorded` are byte for byte as in HEAD; 9: every line under `unsure` is on disk as answered, was left, and holds the old number; 10: every line under `read` is on disk and changed, and every changed line of an authored knowledge page is under `read`, up to the limit of 40 (a batch or a todo answers no `read`: the knowledge lines it changed are printed);
  - new mode `compare <dry-run.json> <answer.json>`: folders, paths with mention counts, `unsure`, `read`, `outside`;
  - the baseline also keeps `knowledge --stale` and `knowledge --drifted`;
  - it knows what renumber leaves alone by design (`skills/`, `metrics/`, `novadev.json`, an index line derived from them): counted, not failed — the two FAIL lines of rev 1's third pass are gone;
  - it knows two owners of a number and several renumberings in one answer: per renumbering a line of HEAD may be untouched, rewritten, or have only its whole name rewritten; a `work.md` that listed the todos of both features may list its own;
  - it knows a cure: when the baseline's lines about a number held twice are gone, that is said as the cure, and what else differs is printed to be read.
- `make-clash.sh` (1a9d662): `--new-batch` (alpha files into a fresh batch — on this tree `file-todo` otherwise reuses the open batch of today, and the clash is a todo number in a shared batch, not a batch name) and `--todo-only` (two recorded todos, no feature; with `--new-batch` the complete batch of rev 1's finding 1). The actor may stand anywhere after the copy.
- `numbers-crosscheck.ts` (565022a, new): a second opinion on the numbers audit with none of its code — per worktree of a clone, every number held twice in the checkout and against the default branch's tip and archive. Read-only.

Documented in the wiki's workflows page (*Test → Tools for a tester's round*) and in the new memory `this-archive-names-the-clash-fixture`.

## Placement
- `tests/tools/renumber-check.ts` 215 → 388 lines; `tests/tools/make-clash.sh` 65 → 93; `tests/tools/numbers-crosscheck.ts` new, 101. Owner: the folder `tests/tools/`, the tester's side of the tests. Not on a hub: none of it is code of the CLI, nothing under `src/` imports it, and neither file imports `src/` (the checker and the cross-check keep their own rules on purpose).

## Verification
- `renumber-check.ts`, the new checks against planted faults (a copy of the tree after a real run): a re-stamped page, a hand-changed wiki line, a `read` line that did not change, an `unsure` line without the old number, an `unsure` line that was changed, a tampered dry run — a FAIL for each; without them every check passed. Evidence: the round's `scenario-2-s2-evidence.txt`, part s2-05-toolcheck.
- Used in every renumbering of the round: 11 runs on copies of this repository and 2 on a copy of a large real project (7,946 files: 65 s per check, every check passed).
- `numbers-crosscheck.ts` was run first where the answer is known (two copies with a clash, one without), then read-only on a real clone with 40 worktrees: its four distinct duplicates are the four the audit names. Evidence: `scenario-5-s5-evidence.txt`.
- `make-clash.sh` with each option built the clash it names (scenario 3, copies s3c, s3d, s3e).
- `bun test`, the whole suite in a memory box, after the last tool commit: see the round's close in `2026-12-01_3/01-renumber-todo-the-default-branch-also-has` (`ai_confirmed.md`).

## Decisions
- Check 10 fails for a feature only. A batch and a todo answer no `read` at all; that is a finding of the round (`2026-12-01_6/03-renumber-read-misses-changed-knowledge-lines`), and a tool that fails on every such run would be noise. It prints the lines instead.
- After a cure the baseline comparison prints what else differs instead of failing: a count, a note that was said for both owners. A cure necessarily changes what `sync --check` says.
- Two checker runs of scenario 3 were made before the checker knew two owners and a cure; their false FAIL lines are marked in the evidence, and the run after the fix is beside them.
- `numbers-crosscheck.ts` knows none of the audit's exceptions on purpose: every difference between the two has to be explained by a rule, by a person.

## Notes
- Built for the round that gates `2026-12-01_3/01-renumber-todo-the-default-branch-also-has`.
- `renumber-check.ts check` runs `novadev sync` in the copy. Never point it at a real project. `numbers-crosscheck.ts` and `audit-numbers.ts` are read-only and may be.
- Follows `2026-12-01_1/01-test-tools-feat-0025` (the tools of round rev 1).
