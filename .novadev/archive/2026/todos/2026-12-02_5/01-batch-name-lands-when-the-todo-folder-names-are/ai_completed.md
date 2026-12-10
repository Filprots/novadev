# ai_completed — batch-name-lands-when-the-todo-folder-names-are

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: a batch name held twice still lands on the default branch when the branch's batch holds only todos whose FOLDER names the archived batch has too (two sessions filed the same brief).

## What I did
- Cause, confirmed by the new test failing on 5c2cad5: `numberClashes` told "added on this branch" by folder name — a todo the archived batch does not have under that name.
- Now (`src/numbers.ts`) "added" is asked of where the branch left the default branch: a todo in `todos/` here that was not in `todos/` at the merge base. A folder name says nothing. `Holdings` has a new `open` view (the batches in `todos/` only) for that question. When git cannot tell, the old folder-name rule is the fallback.
- `mergeFirst` ("merge the default branch in first") is now said only while this checkout still carries todos that WERE there at the merge base — not for a same-named todo this branch made, and so not after the merge (finding 06, part 3).
- `renumberBatch` asks the same: a todo the default branch "shares" is one that was there at the merge base, so the cure is not refused as "one batch" for a same-named todo.

## Placement
nothing new placed — the rule is in `numberClashes`, `renumberBatch` reads the same merge base (`partedAt`).

## Verification
- `tests/numbers.test.ts`, "a batch of the same name whose only todo has a FOLDER name the archived one has too is still a problem — before the merge and after; `doctor` says it once": the PROBLEM line whole before the merge and after a real `git merge main`, no "merge first" after it, `doctor` with one line, `renumber clashes` cures it, the archive unchanged, a clean check. It fails on 5c2cad5.
- The two earlier archived-batch tests still pass (a branch that added a todo with a new folder name; a stale worktree that added nothing).
- Full suite in a memory box: 894 pass, 0 fail, 46 files, 179 s.
- Read-only on the large real clone: `tests/tools/audit-numbers.ts` says the same 2 problems and 2 actions in 48 worktrees as before this change.
