# ai_confirmed — numbers-small-things-of-round-rev-4

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, scenario 5 — **pass**. The lock-file refusal offers only the end (`work stop --take`) while another worktree shows the todo, and both ways when none does (`take-start-alone`, `take-stop-alone`); each leads on to the renumbering. The file-in-shared PROBLEM line names the file and git's "CONFLICT (file location)"; followed (move the file, commit the merge, `sync --after-merge`, `renumber clashes`), it lands and main is clean. `doctor` says an archived-batch clash in ONE line. The batch line says "one name with two batches". Small: the file sentence is missing when `novadev sync` runs before the file is committed (`filesAddedSince` reads commits only); the gate reads commits, so it is told in time. (`scenario-5-s5-evidence.txt`)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb (all in `tests/tools/`; documented in the wiki's workflows page, *Test*). The full list and the whole round's review are in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).

## Escalated to the human
none

## Off-script findings
- The file sentence before the commit. → `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (1)

## Conclusion
Each small thing of rev 4 is fixed as its brief asked.

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (filed for the whole round; the ones of this todo are named above).
