# ai_needstest — parallel-worktrees-same-numbers

**Date:** 2026-12-01
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
My tests run on small fixture projects written for the test. They cannot show what `novadev renumber` does to a real project tree (hundreds of records, a long knowledge log, feature pages that link each other), nor the flow with worktrees from `novadev worktree create`, held locks, the gate and real merges, nor what the audit costs and says in a clone with dozens of worktrees.

## Verified automatically already
- `tests/numbers.test.ts` 16/16 and `tests/renumber.test.ts` 18/18 (the real CLI on fixture projects with real git worktrees and one real merge), 3 docs tests, the full suite.
- Read-only on the real projects: `status`, `todo list`, `file-todo plan` and `features` answer the same as the live CLI; `doctor` in the IRRISketch main checkout differs by two new notes, both real.

## What is riskiest
- A rewrite that misses a place a number is written in, or changes a longer number or another todo's ref (token boundaries in `src/renumber.ts`).
- The two-owner case: a line rewritten that was not certain, or `unsure` flooded.
- The registry entries of a lock after a batch or todo renumber (`moveRegistry`).
- The audit on a clone with many worktrees and branches: time, and a clash reported that is none.
