# ai_completed — renumber-todo-does-not-see-a-lock-that-is-only-a

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 6134cf2

## Prompt
The tester of round rev 3: `novadev renumber todo` asks the registry of locks only. A paused lock that travelled with a merge is a `working.md` with no registry entry; the todo is renumbered with it, and both names are resumed.

## What I did
- `renumberTodo` also reads the lock FILE that holds the todo in this checkout (its own `working.md`, or the batch-root lock that covers it — `lockHolding`, `src/work.ts`). A lock file the registry does not know for this worktree refuses, and says how to go on: resume it here (`novadev work start … --take`) or end it (`novadev work stop … --take`).
- Outside git there is no registry: there a lock file is the holder's own, and the lock follows the renumbering as before.

## Placement
nothing new placed — one check in `renumberTodo`, between the two checks of the registry.

## Verification
- `tests/renumber.test.ts`, new test "a lock that is only a file …": a lock taken, the registry's entries removed (what a merged and removed worktree leaves), the refusal whole, the lock file untouched; after `work stop --take` the todo is renumbered.
- Full suite in a memory box: 887 pass, 0 fail, 46 files, 149 s.
