# ai_confirmed — the-exception-leaves-both-names-to-be-started

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, scenario 4 — **pass**. A todo or batch another worktree shows is refused in BOTH worktrees, with the same way on, and the holder is named; nothing is renamed, so work cannot start on two names. A branch nobody has checked out (`parked-exception`) is the exception that stays: renumbered, and `next` names the parked branch. The way on followed literally (`exception-way-on`: `git merge s2`, remove the worktree, renumber, `novadev worktree merge`) lands one name. One wrinkle: `novadev worktree remove s2` answers "No worktree" for a worktree made by `git worktree add`; `git worktree remove` works, as the refusal also says. No dead end in any state tried; the closest is the same-folder state of finding 1, where the way on that works (`novadev worktree sync <carrier>`) is not the one named. (`scenario-4-s4-evidence.txt`)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb (all in `tests/tools/`; documented in the wiki's workflows page, *Test*). The full list and the whole round's review are in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).

## Escalated to the human
none

## Off-script findings
- The refusal's way on is wrong when the "other worktree" only carries an archived batch with the same folder names. → `2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`

## Conclusion
The owner's decision is in place and holds: no window in which both names can be started.

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (filed for the whole round; the ones of this todo are named above).
