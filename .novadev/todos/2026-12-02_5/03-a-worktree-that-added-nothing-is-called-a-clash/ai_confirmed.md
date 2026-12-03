# ai_confirmed — a-worktree-that-added-nothing-is-called-a-clash

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, scenario 2 — **partial**. The three shapes of the brief (main renumbered a todo; removed one from a batch and archived it; renamed a batch), each looked at in the stale worktree BEFORE its sync: `sync --check` and the gate name no problem, `renumber clashes` says nothing, `renumber todo` and `renumber batch` are refused with "… it has been renumbered / renamed or removed since … Merge the default branch in", and the merge cures it. With a todo of the worktree's own added (OWN=1), the real clash is still a PROBLEM in all four shapes. On the large real clone (read only): 50 worktrees besides main, 42 carry archived batches, 2 reports, both true, 0 false; on a sparse copy of it after main follows its two NEXT ACTIONs, the 38 stale worktrees get no report.
Two things this fix did not reach:
- `doctor` in the stale worktree of the renamed shape still says PROBLEMS (1), "archive/…/<batch> already exists — this name is taken … `novadev renumber batch <batch>`", and that command is refused there. (part s2-02)
- A FEATURE cured on main: after main renumbers one of two features with one id, every stale worktree's `sync --check` and gate fail on "duplicate id", and `renumber feature` there gives a third id, which then conflicts on merge. Merging main in is the cure, and nothing says so. (`scenario-2-s2b-evidence.txt`)
(`scenario-2-s2-evidence.txt`, `scenario-2-s2b-evidence.txt`)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb (all in `tests/tools/`; documented in the wiki's workflows page, *Test*). The full list and the whole round's review are in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).

## Escalated to the human
none

## Off-script findings
- `doctor`'s own line in a stale worktree. → `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`
- A feature cured on main. → `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`
- "it archives the rest here too", said where main renamed the batch. → `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (2)

## Conclusion
Fixed for the numbers audit and the renumber commands, for todos and batches: no stale worktree is called a clash, on fixtures and on a large real clone. The rule is not yet in `doctor`'s archive line nor in the features' "duplicate id" line and `renumber feature`.

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (filed for the whole round; the ones of this todo are named above).
