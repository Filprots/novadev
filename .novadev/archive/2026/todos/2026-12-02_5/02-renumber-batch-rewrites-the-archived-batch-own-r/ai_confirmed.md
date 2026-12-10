# ai_confirmed — renumber-batch-rewrites-the-archived-batch-own-r

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, scenario 1 (and the archive check of scenario 6). In every copy where the same-folder shape was cured (`same-folder-cure`, `same-folder-two`, and the cure after `novadev worktree sync alpha` in the six flows of scenario 1), `git diff --stat -- .novadev/archive` was empty: no file of the archived batch changed, not even the full ref in the archived todo's own record that rev 4 saw rewritten. Where a line may mean either batch (a spark naming the shared full ref), the cure left it and listed it under `unsure`; `tests/tools/renumber-check.ts` (check 11 included) passed every check. The archived batch is byte for byte the same after main archives the cured batch on its day (`clash-to-merge.sh --archive-day`). The same held in all five clash copies of scenario 6. (`scenario-1-scenario-1-s1-evidence.txt`, `scenario-6-s6-evidence.txt`)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb (all in `tests/tools/`; documented in the wiki's workflows page, *Test*). The full list and the whole round's review are in `2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are` (`ai_confirmed.md`).

## Escalated to the human
none

## Off-script findings
- The cure this fix makes safe is itself refused while another worktree carries the archived batch (finding 1 of the round) — not this todo's fault, but it is what a user meets first. → `2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`

## Conclusion
Fixed as the brief asked: `renumber batch` no longer changes a file of an archived batch of the same name, in every order tried.

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5` (filed for the whole round; the ones of this todo are named above).
