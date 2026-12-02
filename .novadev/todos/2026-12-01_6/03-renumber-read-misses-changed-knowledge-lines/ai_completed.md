# ai_completed — renumber-read-misses-changed-knowledge-lines

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 1cafc18

## Prompt
The tester of round rev 2: only `renumber feature` answers `read`, though a batch and a todo change lines of knowledge pages too; and the limit of 40 lines is spent in path order, so one page with many mentions hides every page after it.

## What I did
- `renumber batch` and `renumber todo` answer `read` and say in `next` to read it.
- `changedKnowledge` spends the limit page by page: the first changed line of EVERY changed page, then one more of each page in turn while the 40 last; a page with more changed lines gets a last entry, line 0, "… and N more changed line(s) in this page".
- README and the playbook say it.

## Placement
nothing new placed — `changedKnowledge` and the two answers, `src/renumber.ts`.

## Verification
- `tests/renumber.test.ts`: the batch test and the "was there before the branch" todo test assert `read` and `next` whole; new test "read names every changed page": 46 changed lines in one feature page and one in the glossary — 39 lines and the entry "… and 7 more" for the page, and the glossary's line.
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.

## Notes
`tests/tools/renumber-check.ts` (the tester's) still expects "every changed line, up to 40": the plan of round rev 3 names it under the tools to bring up to date.
