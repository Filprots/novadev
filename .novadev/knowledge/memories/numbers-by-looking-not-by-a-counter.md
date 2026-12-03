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
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-03T10:52:44+01:00 }
stale_after: 2027-06-01T10:52:44+01:00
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
  `**Feature:**` line is worse than one somebody is asked to read. The first test round showed it:
  "the todos a feature page names" looked certain, and a page also names what it must not be
  confused with.
- "It was there where the branch left the default branch" means a RENAME only while this checkout
  does not hold the other owner too. Once the default branch is merged in, the merge base is its
  tip, and the same test would call every clash a rename — the gate then passed on the merged
  result. Any rule that reads the merge base must be tried after `git merge <default>`.
- A page that only mentions a renumbered number gets no new stamp. A stamp says somebody wrote or
  re-read the page; a rewrite of a number is neither, and re-stamping 115 pages took their review
  dates away. The audit instead reads off the folders what was renumbered since the last commit.
- A todo in work has ONE lock, on one name. Renumbering it where the lock is not — or where another
  checkout still shows it under the old name — leaves it in work under one name and free under the
  other. `renumber todo` refuses there (the owner's choice, 2026-12-02). It was first built as a
  line in the answer; the second test round showed why that is not enough: the line reaches only
  the one who renumbers, and the session that loses the guard never sees it. A warning protects
  only the reader of the warning.
- A rule that leaves "lines older than the branch" must hold in every order of the cure: before
  and after the default branch is merged in, with one owner of the number and with two. The second
  round found it in one order only.
- The same hole came back a third time in the third round, for an owner in the ARCHIVE: "both
  owners are in this checkout" was asked of `todos/` and of the feature folders only. A state that
  must never land is asked of the folders as they are — "a batch in `todos/` whose name the archive
  has" — not of where the branch left the default branch. A rule that reads the branch point as
  "it was a rename" hides something once the default branch is merged in; write the test with that
  merge in it.
- The fourth round found the other side of it: a folder NAME is not a todo's identity. Two sessions
  file one brief under one folder name, and a worktree that only still carries a folder the default
  branch renamed is not a second owner. What this branch MADE is asked of where it left the default
  branch — in `todos/` (or `features/`) there, under the very same name, means not made here. That
  question stays right after the merge of the default branch, because the merge base is then the
  default branch's tip, which does not hold what this branch added. Test such a rule in both states
  (before and after `git merge <default>`), and in a stale worktree after each cure the default
  branch makes (`renumber todo`, `renumber batch`, the archive), before that worktree syncs.
- "Shared, so not renamed" needs its exception from the start: when the name or the number really
  is held twice, somebody must begin, or `renumber clashes` has no cure while any old branch of the
  same work exists. Refuse what cures nothing; allow what cures, and say who still has the old one.
