# ai_completed — renumber-batch-takes-no-notice-of-locks

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: `novadev renumber batch` (and `renumber clashes` for a batch) renamed a batch while a todo of it was in work elsewhere, and renamed a batch together with a committed batch-root lock in a clone.

## What I did
- The three lock checks of `renumberTodo` are one function now, `lockRefusal` (`src/renumber.ts`), asked for the todo, and by `renumberBatch` for every todo of the batch: a registry lock in another worktree; a lock FILE here that no worktree of this clone answers for (a todo's own `working.md` or the batch-root lock, found by `lockHolding`); in work here while another worktree shows it under the same name.
- The refusal for a lock elsewhere now says "Renumber it (the batch) once that work has stopped". Its old words, "it is renumbered where it is in work", were wrong where that worktree refuses too (finding 06, part 4).

## Placement
nothing new placed — `lockRefusal` and `carriedByWorktrees` are two helpers in `src/renumber.ts`, beside `whoElse`.

## Verification
- `tests/renumber.test.ts`, describe "renumber batch — a todo of it in work has one lock, on one name": on main (a batch whose name its archive has, the doctor's cure) with a todo in work in a worktree — refused with the line whole, also on a dry run, nothing moves; renamed after `work stop`. A batch-root lock that is only a file (the registry removed, as in a clone) — refused, `working.md` stays; renamed after `work stop --take`. In work here while another worktree shows the batch — refused, renamed after `work stop`. All three fail on 5c2cad5.
