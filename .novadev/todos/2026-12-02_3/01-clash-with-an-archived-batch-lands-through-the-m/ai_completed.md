# ai_completed — clash-with-an-archived-batch-lands-through-the-m

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 6134cf2

## Prompt
The tester of round rev 3: a batch name or a todo number held twice LANDS on the default branch when the other owner is in its archive. The gate fails in the worktree, but `novadev worktree merge` and the queue merge the default branch in first, and then the check passes.

## What I did
- Cause, confirmed: the rule "a number that was there where the branch left the default branch is a rename" is switched off only when this checkout holds the other owner too — and `holdingsHere` names an archived batch without its todos, so an owner in the archive was never "held here". After the merge of the default branch the clash read as a rename.
- `numberClashes` (`src/numbers.ts`) now asks the FOLDERS for this case, never the branch point: a batch in `todos/` whose name the default branch's archive has, and that holds a todo the archived batch does not, is a clash of the batch — before the default branch is merged in and after. A worktree that only still carries an archived batch, and added nothing, has nothing to cure. `Holdings` says which batch names are in the archive.
- Two states, two lines. The archived todos are still in `todos/` here: the line says to merge the default branch in first (its merge archives them here), then `novadev renumber batch`; the command refuses before that, with the same words, and `renumber clashes` says it under `left`. Only this branch's todos are left: the line names `novadev renumber batch`, and `renumber clashes` does it.
- `renumberBatch` (`src/renumber.ts`): a batch in `todos/` whose name this checkout's own archive has is two batches of one name. The one in `todos/` is renamed with what certainly is its own — its files, the full refs of its todos, the short ref of a number only it has. The archived batch is not touched. A bare name that could mean either is answered under `unsure`.
- `novadev doctor` and the archive's "duplicate name" message, which already knew the state on the default branch, name the command.

## Placement
- `Holdings.archived` and the archived case of `numberClashes`: `src/numbers.ts`, where a place's holdings are read. Not on a hub.
- The two-batch path: `renumberBatch`, beside the one-batch path.

## Verification
- `tests/numbers.test.ts`, new test "a batch the default branch has ARCHIVED …": the PROBLEM line whole before the merge (merge first), `clashes` refusing under `left`, the real `git merge main`, the PROBLEM line whole after it, `clashes` curing it, a clean check, and a stale worktree that added nothing: no clash.
- `tests/renumber.test.ts`: "a batch in todos/ whose name the archive also has" (the archived file byte for byte the same; what follows and what is listed, whole) and the doctor line whole.
- The tester's own reproduction, with its tools on throw-away copies, both shapes (`make-clash.sh --todo-only --new-batch --archived` and `--shared-batch --todo-only --archived`, then `clash-to-merge.sh`): the gate fails before and after the merge of the default branch, `worktree merge` and the queue answer "nothing merged" and main's tip does not move; after `renumber clashes` the merge lands a second batch NAME.
- Full suite in a memory box: 887 pass, 0 fail, 46 files, 149 s.

## Notes
On the default branch itself `novadev sync` still says nothing about a batch that is in `todos/` and in the archive until the batch is due; `novadev doctor` does. Making it a problem in `sync` there would stop a project that already has such a batch.
