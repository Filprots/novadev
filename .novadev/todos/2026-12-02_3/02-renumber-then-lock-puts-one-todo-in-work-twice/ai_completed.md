# ai_completed — renumber-then-lock-puts-one-todo-in-work-twice

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 6134cf2

## Prompt
The tester of round rev 3: when the renumbering comes first, one todo is still in work twice — a todo nobody holds, which another place also has, is renumbered, and both names are then started. The owner's decision was wanted.

## What I did
- `renumberTodo`, on a task branch: a todo the default branch has under the same name is refused. A todo a sibling worktree or a branch has under the same name is refused when nothing holds its number twice.
- Still renumbered: a todo only this checkout has; on the default branch, any todo nobody holds (the cure for two that were merged with one number); and a todo whose number really IS held twice and that the default branch does not have, though a sibling or a branch carries it too. In the last two cases `next` says who still has the old number. The line about the default branch is gone: that case is refused now.
- `renumberBatch` follows the same rule. A batch the default branch shares is refused, as before. A batch only a sibling or a branch shares is refused unless its NAME is held twice; then it is renamed and `next` says who still has the old name.

## Placement
nothing new placed — the checks are in `renumberTodo` and `renumberBatch`; `onDefaultBranch` and `whoElse` are two small helpers beside them (`src/renumber.ts`).

## Verification
- `tests/renumber.test.ts`: "a todo another place has under the same name is one todo" (the refusal whole for a todo and for a batch that a sibling worktree and a parked branch carry; then the number and the name are held twice on main — both are renumbered, `next` whole); the refusal whole for a todo the default branch has (two tests); "on the default branch a todo other places also carry is renumbered" (`next` whole).
- The three cases of the brief, by their tests: (a) the default branch has it — refused; (b) a worktree made from the branch — refused; (c) a branch without a checkout — refused.
- Full suite in a memory box: 887 pass, 0 fail, 46 files, 149 s.

## Decisions
- The owner, 2026-12-02: "A · Refuse a shared todo" — on a task branch a todo another place has under the same name is refused; on the default branch it stays allowed.
- Mine, and the owner must know it: ONE exception to that refusal. A todo whose number really is held twice, and that the default branch does not have, is renumbered even when a sibling worktree or an old branch carries it too. Without it `novadev renumber clashes` could cure no clash while any stale branch of the same work exists — and stale branches are the normal state of a clone. The answer names who still has the old number.
- Mine: the same exception for a batch. Before, a batch a sibling shared was always refused; a real clash of batch names then had no cure (the test of the round before had written that dead end down as expected).

## Notes
With the exception, a todo can still have two names between two task branches until they are merged — only where its number was held twice anyway.
