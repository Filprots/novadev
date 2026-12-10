# ai_completed — renumber-batch-rewrites-the-archived-batch-own-r

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: `novadev renumber batch` with two batches of one name in one checkout changed a file of the ARCHIVED batch when a todo folder name is in both.

## What I did
- Cause, as the brief guessed: the two-batch path replaced the full ref `<batch>/<folder>` of each of its todos in every file, the archived batch's own files included.
- `renumberBatch`, two-batch path (`src/renumber.ts`): no file of the archived batch is rewritten — not the full refs, not the short refs. A full ref to a folder name BOTH batches have is followed only inside the batch in `todos/`; elsewhere it could mean either todo, so it is left and listed under `unsure` (with the bare name, in path and line order, each line once).

## Placement
nothing new placed — inside the two-batch path of `renumberBatch`.

## Verification
- `tests/renumber.test.ts`, "a todo folder name BOTH batches have: …": the archived record byte for byte the same, `rewritten` names only the batch's own files, a note in another todo that names the shared full ref is untouched and is the one `unsure` line. It fails on 5c2cad5.
- `tests/numbers.test.ts`, the test of todo 01: after the merge, `renumber clashes` leaves `git status -- .novadev/archive` empty.
