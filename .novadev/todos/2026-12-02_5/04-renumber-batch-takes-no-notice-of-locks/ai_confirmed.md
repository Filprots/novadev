# ai_confirmed — renumber-batch-takes-no-notice-of-locks

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, scenario 3 — **pass**. `renumber batch` is refused, dry run too, while a todo of the batch is in work in another worktree — on main (`lock-cases.sh batch-twin-held`), on a task branch (`exception-batch-held`), and in a clone with a committed batch-root lock (`clone`) — and nothing moves. After `work stop` there (or `work stop --take` in the clone) it renames. A lock of this checkout follows the rename (`batch-own-lock`: one working.md, the registry names the new batch, `work stop` on the new name works). `novadev status` never showed one todo in work twice. Off-script (`batch-added-elsewhere`): main renames a batch while a worktree has a todo of its OWN in that batch in work — no double work; that worktree later renames its batch again and its lock follows; the answer on main does not mention it (small, filed). (`scenario-3-s3-evidence.txt`; its result's heading reads "Scenario 3 — and locks" because the tester's shell ran the backticks of the title; the text is whole.)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb (all in `tests/tools/`; documented in the wiki's workflows page, *Test*). The full list and the whole round's review are in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).

## Escalated to the human
none

## Off-script findings
- A word in `next` about a todo another worktree added to the batch and has in work. → `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (3)

## Conclusion
Fixed as the brief asked: `renumber batch` takes notice of every lock tried, and one todo is never in work under two names.

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (filed for the whole round; the ones of this todo are named above).
