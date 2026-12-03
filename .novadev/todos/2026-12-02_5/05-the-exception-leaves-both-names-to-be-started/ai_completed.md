# ai_completed — the-exception-leaves-both-names-to-be-started

**Date:** 2026-12-03
**Feature:** FEAT-0025
**Commits:** 2d615c5

## Prompt
The tester of round rev 4: with the exception of 2026-12-02_3/02, work starts on the old name in a second worktree and on the new name in the first until the two are merged. The owner's decision was wanted.

## What I did
- On a task branch `renumber todo` and `renumber batch` refuse when another WORKTREE shows the todo or the batch under the same name — whether its number is held twice or not. The refusal names the worktree, the holder when a todo is in work there, and the way on: bring what that worktree holds into this branch if it is wanted (`git merge <branch>`), remove that worktree, then renumber here.
- The exception stays only for branches nobody has checked out (and a worktree whose folder is gone): nobody can start work there.
- On the default branch nothing changed: a todo other worktrees carry is still renumbered there (the cure for two todos merged with one number), unless a lock stops it.

## Placement
nothing new placed — `carriedByWorktrees` in `src/renumber.ts` writes the refusal for both commands.

## Verification
- `tests/renumber.test.ts`, "a todo another place has under the same name is one todo: refused on a task branch — in another worktree always, …": refused with the line whole for a todo and a batch while a worktree shows them, also after main gives the number and the name to something else; after `git worktree remove` the two branches are left, and the todo and the batch are renumbered with `next` naming them.
- "a clash that is not this checkout's to cure now is said under \"left\"": the todo (in work in the other worktree, holder named) and the batch are both under `left`; the feature is renumbered.
- "in work here, a todo only this worktree has … until another worktree has it too": the new refusal whole.

## Decisions
- The owner, 2026-12-03: "2 A" — refuse when another worktree carries the todo or batch; the exception stays only for branches that nobody has checked out. A real clash between two live worktrees of the same work needs one of them to be merged or removed first.
