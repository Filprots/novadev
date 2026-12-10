# ai_confirmed — renumber-read-misses-changed-knowledge-lines

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 3. The review of the whole round — every scenario, every finding, the tools — is in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`). This todo is scenario 2.

- **Scenario 2 — pass.** (1) A batch and a todo answer `read`: `renumber batch 2026-11-12_1` → 8 lines in 7 pages; `renumber todo 2026-11-29_1/01 --to 7` → 8 lines in 6 pages; both with the line in `next` that says to read them. (2) The limit is spent page by page: in rev 2's reproduction (45 rows in one feature page, one line in `wiki/conventions.md`) all 6 changed pages are named, the wiki line is listed ("| FEAT-0026 | the OLD id of a repository that was merged in: it must stay |"), and the long page lists its first 33 lines and "… and 12 more changed line(s) in this page"; 40 lines carry a number. On a copy of a large real project (8,058 files under `.novadev/`, 627 concepts): the batch that 98 knowledge pages name → 102 entries, one line for each of the 98 pages and four "… and 1 more"; the feature run of rev 2 again → 141 changed lines in 18 pages, all 18 named in 40 lines, the page with 112 mentions lists 11 and "… and 101 more". Every listed line changed; every count is right; the dry run lists what the real run lists. (`scenario-2-s2-evidence.txt`)

## Tools built for it
Todo `2026-12-02_2/01-test-tools-feat-0025-round-3`, commit 7d8d856, in `tests/tools/`: `renumber-check.ts`, check 10 — the thing the plan said was the tester's to bring up to date: every changed authored page named by its first changed lines, one `line: 0` entry with the right count, at most 40 numbered lines or one per page, the limit spent page by page; for a feature, a batch and a todo. Tried against six planted faults before it was trusted (part s2-04 of the evidence).

## Escalated to the human
none

## Off-script findings
- How long `read` is, as the plan asks: for the feature on the large project 41 entries (207 lines of JSON) — a person can act on it. For the batch 102 entries (512 lines of JSON): readable, but 90 of the 98 lines hold a WHOLE todo ref of the batch (88 are `resource: todo:<batch>/<todo>` sources) and cannot mean anything else; the 8 that hold the bare batch name are not set apart. And a line is cut at 200 characters, so the number may be past the cut (3 of 98). → `2026-12-02_3/06-numbers-small-things-of-round-rev-3` (its second point)

## Conclusion
Both gaps of the brief are closed: every kind of renumbering answers `read`, and no changed page is hidden behind a page with many mentions — on this repository and on a bundle of 627 concepts. The list is as long as the pages that changed; for a batch most of it is certain.

## Follow-ups
`2026-12-02_3/06-numbers-small-things-of-round-rev-3`
