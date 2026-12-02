# ai_needstest — renumber-then-lock-puts-one-todo-in-work-twice

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
What the refusal does to real work: the three cases of the brief in real worktrees, and above all its exception — a todo or a batch whose number or name really is held twice while another worktree or an old branch of the same work carries it.

## Verified automatically already
`bun test` in a memory box: 887 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
A dead end: a real clash that every renumber command refuses. I allowed the exception to avoid it; a state I did not think of may still be one.
