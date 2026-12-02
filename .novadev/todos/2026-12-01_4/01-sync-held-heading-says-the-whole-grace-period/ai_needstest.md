# ai_needstest — sync-held-heading-says-the-whole-grace-period

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0004
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
The heading on a real tree with batches before and after their date, on the default branch and on a task branch.

## Verified automatically already
`bun test` in a memory box: 882 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
The line for a batch past its date promises what `novadev sync` on the default branch does: wrong if something else holds the batch back.
