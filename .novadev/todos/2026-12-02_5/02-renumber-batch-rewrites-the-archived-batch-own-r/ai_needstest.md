# ai_needstest — renumber-batch-rewrites-the-archived-batch-own-r

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-opus-5-5

## Why a tester is needed
A real tree in which two batches of one name share folder names, cured with `renumber batch` after the merge.

## Verified automatically already
`bun test` in a memory box: 894 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding; each fails on 5c2cad5.

## What is riskiest
A line of the batch's own todo that is neither rewritten nor listed; any byte of the archived batch changed.
