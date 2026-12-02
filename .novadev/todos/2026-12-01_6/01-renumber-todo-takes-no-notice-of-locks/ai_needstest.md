# ai_needstest — renumber-todo-takes-no-notice-of-locks

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
Locks as two sessions really hold them — worktrees from `novadev worktree create`, a holder and a second session, the main checkout's `status` and `todo list`, a lock a dead worktree left — and every other way around the refusal that a fixture did not think of.

## Verified automatically already
`bun test` in a memory box: 882 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
The refusal when the holder renumbers its OWN todo is deliberately absent (scenario 6, step 4): if that is wrong in some real state, `renumber clashes` fails where it is needed most, or a lock is left guarding nothing.
