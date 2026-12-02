# ai_needstest — worktree-gate-shows-the-end-of-the-failed-check

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0019
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
What the gate, the merge and the queue print in the flows where rev 2 saw only the end of the check.

## Verified automatically already
`bun test` in a memory box: 882 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
A project whose own gate command prints lines that start with ✗ for another reason.
