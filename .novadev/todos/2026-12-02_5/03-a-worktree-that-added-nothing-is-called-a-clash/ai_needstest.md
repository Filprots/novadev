# ai_needstest — a-worktree-that-added-nothing-is-called-a-clash

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-opus-5-5

## Why a tester is needed
Every stale worktree of a large real clone after the default branch follows its own NEXT ACTION (renumber a todo, rename a batch, archive), looked at BEFORE it syncs.

## Verified automatically already
`bun test` in a memory box: 894 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding; each fails on 5c2cad5.

## What is riskiest
A real clash beside a stale carry that is now hidden; a refusal whose "merge the default branch in" then conflicts.
