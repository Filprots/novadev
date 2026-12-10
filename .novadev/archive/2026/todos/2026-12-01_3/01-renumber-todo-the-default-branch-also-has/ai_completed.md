# ai_completed — renumber-todo-the-default-branch-also-has

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 28bbda1

## Prompt
The rest of finding 7 of test round rev 1: the brief says "`novadev renumber batch` (and `todo`) says nothing about a batch or todo that the default branch or another worktree also carries under the same name"; commit 641e74d covered the batch only. And the owner's decision of 2026-12-01 (2 A): the fixes of batch 2026-12-01_2 are tested again by a tester agent before `same-numbers` is merged.

## What I did
- `renumberTodo` (`src/renumber.ts`): when this checkout is not the default branch and the default branch holds the same todo folder, the answer's `next` says so: "<batch>/<folder> is also on the default branch <name>, and keeps its old number there until this branch is merged: a lock on it there and the lock on it here do not see each other. Merge this branch soon, or renumber the todo on the default branch instead." The todo is renumbered as before, and the lock follows.
- README (*Numbers in parallel worktrees*): one bullet for it.
- The feature page of FEAT-0025 said the clash is a PROBLEM "only while the task branch has not merged the default branch". That was true for the code of round rev 1 and is fixed in 641e74d; the page now says what holds. Its line on a renamed folder names the condition (this checkout does not hold the other owner too).
- Opened round rev 2 of `FEAT-0025-unique-numbers-and-renumber` on this branch (`novadev totest --round`: it archived the round of rev 1 here, with every result) and revised the plan for the seven fixes and this one. This todo carries the gate.

## Placement
nothing new placed — one `find` and one line of the answer in `renumberTodo`, beside the check it belongs to.

## Verification
- `tests/renumber.test.ts`: "a thing that was there before the branch is meant by its old lines: they follow" now asserts `next` whole, with the new line — it fails on 641e74d. New test "a todo only this branch has, and a todo renumbered on the default branch itself, get no such word".
- Full suite in a memory box: 870 pass, 0 fail, 46 files, 172 s (869 before this todo, on the branch with the default branch merged in).
- `novadev sync --check` and `novadev doctor` on the branch: see the close of this round.
- Not shown by my tests, handed to a tester (round rev 2): the seven fixes and this word on real trees and in the real flows — the plan says which.

## Decisions
- The owner, 2026-12-01, on the report of this work: "1 yes merge! A 2. A 3 yes" — 2 A is "re-test the fixes with a tester agent before `same-numbers` is merged".
- A word in the answer, not a refusal. The brief of finding 7 offers both. A refusal fits a batch (renaming it in one checkout splits it, and nothing ever asks for it). For a todo it would take away two things that are wanted: renumbering, on a branch, a todo that was there before the branch (`tests/renumber.test.ts` keeps that case), and on the default branch the cure of two todos that were merged with one number while other branches still carry them. The harm that is left — until the merge the default branch shows the todo under its old number with no holder — is said in the answer. The tester is asked to judge whether that is enough (plan, scenario 6).
- Batch 2026-12-01_2 is finished (`completed.md`), and novadev does not reopen a finished batch. So this todo carries the gate of round rev 2 for those seven fixes too, and the plan names them.

## Notes
- The word is said for the default branch only. A sibling worktree that carries the same todo folder is not named: stale branches carry most todos, and the line would be said for nearly every renumbering.
