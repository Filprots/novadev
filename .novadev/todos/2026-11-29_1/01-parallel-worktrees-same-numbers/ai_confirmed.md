# ai_confirmed — parallel-worktrees-same-numbers

**Date:** 2026-12-01
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Every scenario passed as the plan defines pass and fail. Runs beyond the plan's steps found seven problems; one of them lets novadev's own merge command land a number held twice (see *Conclusion*). Each result is in the round's `test-results/`, with one evidence file per run. All runs were on throw-away copies; the real projects were only read.

- **Scenario 1 — pass.** Three worktrees from `novadev worktree create` took FEAT-0026, 0027, 0028 and batches 2026-12-01_1, _2, _3; the main checkout took FEAT-0029 and 2026-12-01_4. Nothing skipped, each command 0.06–0.07 s, no clash line in any `sync --check`. Two worktrees that both carry an open batch took todo numbers 02 and 03. (`scenario-1-scenario-1-evidence.txt`)
- **Scenario 2 — pass** on this repository, as written. Feature FEAT-0009 → FEAT-0026 (15 files), batch 2026-11-12_1 → 2026-11-12_3 (18 files, 47 mentions), todo 2026-11-29_1/01 → 03 (14 files, 30 mentions). Each dry run named what the real run changed and changed nothing. After each: no old mention left (the run's own log entries aside), `sync` without PROBLEMS, `sync --check`, `doctor`, `links` exit 0 and say what they said before, every `work.md` the same, one Update entry per recorded concept, `FEAT-00090` and `2026-11-12_10` untouched, nothing outside `.novadev/`. (`scenario-2-scenario-2-evidence.txt`)
  - Second pass, planted data — **pass**: token boundaries hold on three lines of decoys, `verified` stamps are kept, 15 refused calls change nothing, the feature with the open test task moves with its task. One finding: stale and drifted pages (follow-up 02). (`scenario-2-scenario-2-second-pass-evidence.txt`)
  - Third pass, a copy of a large real project (7,937 files, 622 concepts) — **partial**: complete and clean mechanically (1,249 files and 2,432 mentions in 0.7 s; archived test rounds move too), but two mapping tables that use the id for something else were rewritten (follow-up 04), and 115 concepts were re-stamped, 35 of them no longer listed as drifted (follow-up 02). (`scenario-2-scenario-2-third-pass-large-real-project-evidence.txt`; the project's names are redacted there. Its log had 3,973 lines at the start.)
- **Scenario 3 — pass** as written. In beta `sync --check` fails with one PROBLEM line per clash, each naming both owners and the command; the gate fails. `renumber clashes --dry-run` lists both and changes nothing; the real run cures both; the gate passes; `git merge beta` has no conflict; main has two features, two batches, no "duplicate id", no "share the number". (`scenario-3-scenario-3-evidence.txt`)
  - Another order of the same steps — **partial**: with the default branch merged into the task branch first, the clash is not seen, and `novadev worktree merge` lands a todo-number clash (follow-up 01). (`scenario-3-scenario-3-4-variations-evidence.txt`)
- **Scenario 4 — pass** as written. With both features in one checkout, only beta's own folders, its test task and its certain records were rewritten; alpha's are byte for byte the same; `unsure` held 5 + 1 lines, each a bare number that could mean either, none from a derived file; after one correction by hand `sync` has no PROBLEMS. (`scenario-4-scenario-4-evidence.txt`)
  - A variation — **partial**: when beta's feature page names alpha's todo in a sentence, alpha's record is rewritten (follow-up 03). (`scenario-3-scenario-3-4-variations-evidence.txt`, part 04-v2)
- **Scenario 5 — pass.** With 41 worktrees and 62 branches the CLI under test adds 92–125 ms to `sync --check`, `doctor` and `file-todo plan` (medians of three runs, against the default branch's CLI). Read-only on the real clone with 38 worktrees: 2 problems (worktrees `<worktree 1>` and `<worktree 2>`) and 2 actions on `main`, as the builder saw; all four folders opened and real; a listing of my own found nothing else. In the copy, one clash is said once per owner, and a renamed folder is no clash. (`scenario-5-scenario-5-evidence.txt`; todo names of that project redacted)
- **Scenario 6 — pass.** After `renumber batch` in the worktree, the lock file, the registry entries, `status` in both checkouts and `worktree mr` name the new batch; the waypoint and the stop work on the new ref; no lock is left under the old name. The same holds for `renumber todo`. (`scenario-6-scenario-6-evidence.txt`)

## Tools built for it
Todo `2026-12-01_1/01-test-tools-feat-0025`, commit c0900b9, all in `tests/tools/`: `copy-project.sh` (the throw-away copy, with worktrees and parked branches), `make-clash.sh` (the clash two clones would make), `renumber-check.ts` (is a renumbering complete, and did nothing else change), `time-commands.ts` (the timer), `audit-numbers.ts` (the audit in every worktree of a clone, read-only). Documented in the wiki's workflows page (*Test*) and in the memory `a-clone-of-a-worktree-has-the-wrong-default-branch`.

## Escalated to the human
none

## Off-script findings
- The gate holds only until the task branch merges the default branch. After that merge `sync --check` and `worktree gate` pass with nothing renumbered, `renumber clashes` finds nothing, and `novadev worktree merge beta --yes` says "✓ the gate passed on the merged result" and lands two todos with one number. A feature id is still stopped by the older "duplicate id" line, which names no command. → `2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in`
- `renumber … --by` re-stamps every concept that names the number: a page past its `stale_after` and a drifted page are no longer listed, and `generated` names the renumberer. → `2026-12-01_2/02-renumber-by-restamps-pages-and-clears-stale-and`
- With two owners, a todo the feature page merely names counts as its own: the other owner's `**Feature:**` line is rewritten, silently. → `2026-12-01_2/03-renumber-takes-a-todo-the-feature-page-names-as`
- With one owner, every bare mention is rewritten, also lines that mean something else (old ids of merged-in repositories; text from before the number existed), and none is listed to be read. → `2026-12-01_2/04-renumber-changes-lines-that-mean-something-else`
- A worktree whose folder was deleted without `git worktree prune` hides its branch from the allocation: `features --new` gave out FEAT-0026 again. → `2026-12-01_2/05-free-number-misses-branch-of-a-deleted-worktree`
- `renumber clashes --dry-run` names two files of the second clash at their path before the first renumbering; the log note of a renumbered feature always says "was held twice". → `2026-12-01_2/06-renumber-answers-dry-run-paths-and-held-twice-no`
- A batch the default branch also has, renumbered in a worktree: on main the same todo shows as open under the old name and `work start` there is taken. → `2026-12-01_2/07-renumber-batch-the-default-branch-also-has`
- The plan's setup is not enough for a copy: a clone of a worktree on branch `same-numbers` has origin/HEAD → `same-numbers`, and novadev then calls that the default branch, also with `main` checked out. `tests/tools/copy-project.sh` removes the remote. No todo: it is in the tool and in the new memory.
- The gate's failure text shows the last lines of `sync --check`, not the PROBLEM lines; one runs `sync --check` to read them. Not from this todo; no todo filed.

## Conclusion
What the todo built works as its plan says: numbers are unique across the worktrees and local branches of a clone, the audit names exactly the real clashes at a cost of about 0.1 s, `novadev renumber` moves and rewrites completely and its dry run is true, and locks follow.

It is not finished. The first follow-up matters most: the promise "the gate fails before the merge" does not hold in the flow novadev itself prescribes, because `worktree sync`, `worktree merge` and the merge queue merge the default branch into the task branch first. A todo number held twice then lands with no word. Until `2026-12-01_2/01` is fixed, a builder must run `novadev sync --check` BEFORE merging the default branch into the branch, and cure what it says then. The feature stays `in-progress`; its page says so.

The second and fourth follow-ups are about what a renumbering leaves in the knowledge: use `--by` knowing that it resets re-check dates, and read the pages under `recorded` after a run on an old, widely named number.

## Follow-ups
`2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in`, `2026-12-01_2/02-renumber-by-restamps-pages-and-clears-stale-and`, `2026-12-01_2/03-renumber-takes-a-todo-the-feature-page-names-as`, `2026-12-01_2/04-renumber-changes-lines-that-mean-something-else`, `2026-12-01_2/05-free-number-misses-branch-of-a-deleted-worktree`, `2026-12-01_2/06-renumber-answers-dry-run-paths-and-held-twice-no`, `2026-12-01_2/07-renumber-batch-the-default-branch-also-has`
