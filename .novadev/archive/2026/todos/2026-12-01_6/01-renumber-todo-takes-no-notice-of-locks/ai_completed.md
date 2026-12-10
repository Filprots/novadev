# ai_completed — renumber-todo-takes-no-notice-of-locks

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 1cafc18

## Prompt
The tester of round rev 2: `novadev renumber todo` takes no notice of who holds the todo. The holder can renumber a todo the default branch also has, and it then reads "open" there; and a checkout that does not hold the lock can renumber a todo that is in work elsewhere and start it under the new number.

## What I did
- `renumberTodo` (`src/renumber.ts`) reads the clone's lock registry before anything moves. A todo that is in work in ANOTHER worktree is refused, with the worktree and the holder. A todo that is in work HERE is refused when another checkout shows it under the same name — the default branch, or a sibling worktree. Both on a dry run too.
- The holder still renumbers a todo only its own worktree has (the flow of `renumber clashes` on a task branch): the lock follows, as before.
- A todo nobody holds, which the default branch also has, is renumbered as before; the line in `next` now says "work that starts on the one name does not guard the other".
- `renumber clashes` no longer stops half way on such a refusal: it says it under `left`, with the reason, and renumbers the others. The refusal of a shared batch is said there too (it was thrown, after the feature had already been renumbered).

## Placement
- The checks: `renumberTodo`, beside the other refusals. `Refused` (a class of error `clashes` reports and goes on): `src/renumber.ts`.
- `Place.checkout` — is this place a checkout somebody can work in: `src/numbers.ts`, where the places are made. Not on a hub.

## Verification
- `tests/renumber.test.ts`, new group "a todo in work has one lock, on one name": in work in another worktree (the refusal whole, a dry run the same, nothing moved, the todo beside it still renumbered); in work here with the default branch holding it (the refusal whole, the lock untouched); in work here in a todo only this worktree has (renumbered, the lock follows, `work stop` on the new ref) — and refused once a sibling worktree has it too.
- New test "a clash that is not this checkout's to cure now is said under left": the feature is renumbered, the todo held elsewhere and the shared batch are both under `left`, whole, and nothing of them moved.
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.

## Decisions
- The owner, 2026-12-02: "1a" — refuse while the todo is in work, keep the line for a todo nobody holds.
- Mine: the holder is NOT refused for a todo only its own worktree has. Without that, `renumber clashes` could not cure a clash on the todo a builder is working on, which is its main use. The tester's brief names the same exception.
- Mine: a branch without a checkout that carries the folder does not block the holder: nobody can start work there.

## Notes
A lock left in the registry by a worktree that no longer exists refuses too; the message names that worktree. `novadev work` has the commands that clear such a lock.
