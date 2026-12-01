# ai_needstest — renumber-todo-the-default-branch-also-has

**Date:** 2026-12-01
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
The seven fixes of batch 2026-12-01_2 (commit 1bd4644) and this todo's word in `renumber todo` are shown by my tests on small fixture projects only. Round rev 1 found all seven defects on REAL trees and in the real flows — a knowledge bundle with stale and drifted pages, pages that use a number for something else, `novadev worktree merge` after the default branch was merged in. My tests cannot show that the fixes hold there, nor that the changed rewrite (lines left as they are, `read`, `unsure`) did not break what rev 1 passed.

## Verified automatically already
- `bun test` in a memory box: 870 pass, 0 fail, 46 files.
- One test per finding that fails on the code rev 1 tested (`tests/numbers.test.ts`, `tests/renumber.test.ts`); the plan lists them by finding.
- Two of the tester's reproductions, run once by me: finding 1 (`novadev worktree merge beta --yes` now answers "the checks failed on the merged result — nothing merged") and finding 2 (FEAT-0009 renumbered with `--by` on a copy: `novadev status` still says "1 stale").

## What is riskiest
- `numberClashes` with both owners in one checkout (finding 1): a second way around the gate — the merge queue, a todo-only clash, another order of the steps.
- The audit's excuse for a page whose only change is a renumbered number (`renumberedSinceCommit`, `unrecordedChanges`): on a large real bundle it may excuse too much (a page that was also changed by hand) or too little (`sync` asks for hundreds of entries).
- `olderLines`: a line left that should have followed, on a real tree with a long history.
- Scenario 6, step 4: a todo the default branch also has is renumbered with a word in the answer, not refused. Whether that is enough is a judgement I ask the tester for.
