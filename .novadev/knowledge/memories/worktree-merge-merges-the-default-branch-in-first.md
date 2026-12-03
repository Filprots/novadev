---
type: Gotcha
title: "`novadev worktree merge` and the merge queue merge the default branch INTO the worktree first — a check that fails only while two owners are in different places passes on that merged result"
description: "When you test (or change) a check that compares a task branch with the default branch — a number held twice, a clash, a claim — around `novadev worktree merge`, `worktree queue run` or `worktree sync`: before you call a run 'the cure before the default branch is merged in', and when the gate fails in the worktree but the merge goes through."
tags: [testing, tester, worktree, merge, queue, gate, clash, numbers, archive, order, merged-result, make-clash]
created: 2026-12-02
sources:
  - id: found
    resource: todo:2026-12-02_2/01-test-tools-feat-0025-round-3
    title: round rev 3 of FEAT-0025-unique-numbers-and-renumber, scenario 3
  - resource: todo:2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m
  - resource: repo:tests/tools/clash-to-merge.sh
  - resource: repo:src/worktree.ts
generated: { by: claude-code/claude-fable-5-2-tester, at: 2026-12-02T19:25:49+01:00 }
stale_after: 2027-06-01T11:28:05+01:00
verified:
  - { by: claude-code/claude-opus-5-5-tester, at: 2026-12-03T11:28:05+01:00 }
---
`novadev worktree merge <name> --yes` and `novadev worktree queue run` first bring the worktree
"on the newest default branch": they merge the default branch INTO the worktree's branch, commit
there (`novadev sync --after-merge`), and run the gate on THAT result. Only then do they merge
into the default branch.[^found]

Two things follow.

- **One failed attempt changes the worktree.** After it, the worktree holds everything the default
  branch holds. A test of "the cure BEFORE the default branch is merged in" has to cure before any
  merge attempt; a plan that says "gate, merge, queue, then cure" runs the cure in the other order
  both times.
- **What decides is the check with both sides in ONE checkout.** A check that sees a clash only
  while the two owners are in different places fails in the worktree, and then passes on the merged
  result — and the merge lands. Round rev 1 found that for a feature id; round rev 3 found it again
  for a batch whose other owner is in the default branch's archive
  (`2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m`).

**Why:** the gate a builder sees fail and the gate the lead's merge runs are not the same check on
the same tree. "The gate fails, so it cannot land" is true only for what still fails after the
default branch is merged in.

**How to apply:**
- Test every rule about a task branch against the default branch twice: as the branch is, and after
  `git merge <default branch>` plus `novadev sync --after-merge` in the worktree. Then run the real
  `novadev worktree merge` and look whether the default branch's tip moved.
- `tests/tools/clash-to-merge.sh <copy> --no-merge-attempt` keeps the first order; `--merge-main-first`
  is the second by hand; without either, the merge attempt comes first and says whether anything
  landed.
- Put the other owner in every place it can be on the default branch — `todos/`, and the archive
  (`tests/tools/make-clash.sh <copy> --archived`).
