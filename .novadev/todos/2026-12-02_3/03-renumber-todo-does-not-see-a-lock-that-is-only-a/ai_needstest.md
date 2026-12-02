# ai_needstest — renumber-todo-does-not-see-a-lock-that-is-only-a

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
A lock that is only a file in real trees: a paused lock that travelled with `novadev worktree merge`, a clone from another machine, a batch-root lock.

## Verified automatically already
`bun test` in a memory box: 887 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
The holder's own renumbering (a lock the registry knows) must not be refused by the new check; and the two ways out the refusal names must work as written.
