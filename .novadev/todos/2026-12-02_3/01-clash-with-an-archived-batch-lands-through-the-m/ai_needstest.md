# ai_needstest — clash-with-an-archived-batch-lands-through-the-m

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
The archived batch in the real flows (`novadev worktree merge`, the queue, both orders, the cure in the wrong order) and on a real clone, where dozens of worktrees still carry batches the default branch has archived: the rule must fire for the one that added a todo and for no other.

## Verified automatically already
`bun test` in a memory box: 887 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
A false PROBLEM in every stale worktree of a large clone would stop all their gates at once. And the two-batch path of `renumber batch`: a line of the worktree's own todo that is neither rewritten nor listed.
