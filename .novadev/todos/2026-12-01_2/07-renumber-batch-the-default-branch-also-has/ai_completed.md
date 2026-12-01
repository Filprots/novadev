# ai_completed — renumber-batch-the-default-branch-also-has

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester: a batch the default branch also has, renumbered in a worktree — the lock follows the new name, so in the other checkouts the same todo is free under the old name until the merge.

## What I did
- `renumber batch` now refuses a batch that another place of the clone shares (the default branch, a sibling worktree or branch holds a todo folder of it): it is one batch, and renaming it in one checkout splits it. The refusal names the place and the todos, and says what to do: `novadev renumber todo <batch>/<folder>`. A batch nobody else holds, and a batch that only has the same NAME elsewhere, are renamed as before.

## Placement
nothing new placed — one check in `renumberBatch` (`src/renumber.ts`).

## Verification
- `tests/renumber.test.ts`, new test "a batch another place shares is one batch": the refusal word for word in a worktree whose batch is on the default branch, nothing moved; a batch only that worktree has is renamed.
- Full suite in a memory box: 852 pass, 0 fail, 45 files.

## Notes
`renumber clashes` never asked for this: it answers a shared batch's clash as a todo, not as a batch.
