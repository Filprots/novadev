---
type: Gotcha
title: A `git clone` of a checkout keeps origin/HEAD, so novadev calls the source's checked-out branch the default branch — and a fresh clone has no merge driver
description: When you make a throw-away copy of a project with `git clone` to test novadev in it (worktrees, the gate, merges, the numbers audit), before the first command in the copy.
tags: [testing, tester, clone, copy, default-branch, origin-head, merge-driver, worktree, tools]
created: 2026-12-01
sources:
  - id: found
    resource: todo:2026-12-01_1/01-test-tools-feat-0025
    title: the first copy of round FEAT-0025-unique-numbers-and-renumber
  - resource: repo:tests/tools/copy-project.sh
  - resource: repo:src/git.ts
generated: { by: claude-code/claude-fable-5-2-tester, at: 2026-12-01T16:41:55+01:00 }
stale_after: 2027-06-01T10:54:07+01:00
verified:
  - { by: claude-code/claude-opus-5-5, at: 2026-12-03T10:54:07+01:00 }
---
A clone of a checkout that is on branch `x` has `refs/remotes/origin/HEAD → origin/x`. `defaultBranch`
(`src/git.ts`) asks that ref first, so in the copy novadev answers `x` as the default branch — even after
you make a branch `main` and check it out. Every rule that depends on the default branch is then judged
the wrong way round: where archiving happens, and which checkout the numbers audit treats as "the
default branch".[^found] A fresh clone also lacks the `novadev-derived` merge driver that
`.gitattributes` names; `novadev sync` lists that as a NEXT ACTION until `novadev deploy` ran there.

**Why:** a test of "a task branch against the default branch" in such a copy passes or fails for the
wrong reason, and nothing says so: the commands all answer.

**How to apply:** make copies with `tests/tools/copy-project.sh`. It removes the remote (the copy can
never push, and git no longer answers the source's branch), makes `main`, and runs `novadev deploy` of
the CLI under test. By hand: `git remote remove origin`, `git checkout -b main`, then
`bun <checkout under test>/bin/novadev.ts deploy` in the copy.
