---
type: Decision
title: A new number is found by looking at every worktree and branch of the clone — there is no counter
description: When you are about to change how novadev gives out a feature id, a batch name or a todo number, or want a shared counter or a reservation file for them, or want to make a clash with a sibling worktree fail the gate.
tags: [numbers, renumber, worktree, counter, registry, clash, gate]
created: 2026-12-01
sources:
  - id: decided
    resource: todo:2026-11-29_1/01-parallel-worktrees-same-numbers
    title: the design of the clone-wide numbers and of novadev renumber
  - resource: repo:src/numbers.ts
generated: { by: claude-code/claude-fable-5-2, at: 2026-12-01T16:09:59+01:00 }
stale_after: 2027-05-30T16:09:59+01:00
---
The next feature id, batch name and todo number is "one past the highest" over what every
worktree's checkout and every local branch HOLDS, read each time (`src/numbers.ts`). Nothing is
counted or reserved in the git common dir.[^decided]

**Why:** a counter is a second truth. A folder made by hand, by an older novadev, in another
clone, or removed again would disagree with it, and it would need a migration and a lock. The
folders are the truth already, and a sibling's uncommitted folder is on disk to be read. The cost
is small: a few folder listings per worktree, one `git ls-tree` per branch no worktree has
checked out.

**How to apply:**

- Keep giving numbers out without state. What looking cannot see — another clone, a branch that
  is only on a remote, two allocations in the same instant — is caught by the audit
  (`numberClashes`) and cured with `novadev renumber`, on the branch, before the merge.
- Only a clash with the DEFAULT branch is a problem (the gate fails on the task branch). A clash
  with a sibling stays a NEXT ACTION: either side may renumber, and a gate that failed on both
  would stop both until they agreed.
- Two todos with one number in a batch are a NEXT ACTION, not a problem: a project that already
  has such a batch must not stop syncing after an upgrade (one consumer project had two).
- When two owners of a number are already in one checkout, `renumber` rewrites only what is
  certain and answers the rest as `unsure`. Do not "improve" that into guessing: a wrong
  `**Feature:**` line is worse than one somebody is asked to read.
