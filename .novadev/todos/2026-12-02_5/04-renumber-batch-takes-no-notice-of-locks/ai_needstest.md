# ai_needstest — renumber-batch-takes-no-notice-of-locks

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-opus-5-5

## Why a tester is needed
Locks in real trees: a todo of a batch in work in another worktree, a batch-root lock committed and cloned.

## Verified automatically already
`bun test` in a memory box: 894 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding; each fails on 5c2cad5.

## What is riskiest
A batch renamed while a todo of it is in work anywhere in the clone.
