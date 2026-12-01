---
type: Feature
id: FEAT-0025
title: Unique numbers across worktrees, and novadev renumber
description: "Parallel worktrees stop taking the same feature id, batch name or todo number (a new number looks at every worktree and local branch of the clone), `novadev sync` says when a number is held twice — a problem on a task branch when the default branch holds it — and `novadev renumber feature|batch|todo|clashes` gives it another number and rewrites every reference."
feature-status: in-progress
status: draft
area: work
created: 2026-12-01
tags: [numbers, renumber, feature-id, batch-name, todo-number, worktree, parallel, clash, duplicate-id, merge, dry-run]
touches: [src/numbers.ts, src/renumber.ts, tests/numbers.test.ts, tests/renumber.test.ts]
depends-on: [FEAT-0005, FEAT-0002, FEAT-0009]
supersedes: []
superseded-by: []
conflicts-with: []
sources:
  - resource: todo:2026-11-29_1/01-parallel-worktrees-same-numbers
generated: { by: claude-code/claude-fable-5-2, at: 2026-12-01T16:09:59+01:00 }
stale_after: 2027-12-01T16:09:59+01:00
---

# FEAT-0025 — Unique numbers across worktrees, and novadev renumber

## What it does

- **A new number looks at the whole clone.** `novadev features --new`, `novadev new` and
  `novadev file-todo` take one past the highest feature id, same-day batch name or todo number of
  a batch — in this checkout, in the checkout of every other worktree (uncommitted folders count)
  and on every local branch no worktree has checked out. Outside git, or with one checkout,
  nothing changes.
- **`novadev sync` and `novadev doctor` say when a number is held twice:**
  - two todos of one open batch with one number: a NEXT ACTION (`<batch>/01` names both) — said
    where one of them was made, and on the default branch when both are there already;
  - a feature id, a batch name or a todo number of a task branch that the default branch gave to
    something else: a PROBLEM there, so `sync --check` and the worktree gate fail before the merge;
  - the same against a sibling worktree or local branch: a NEXT ACTION on both sides (a sibling
    that only carries the default branch's folder is not a second owner: told once);
  - a number that existed where the branch left the default branch is a rename, never a clash;
    on the default branch itself nothing is said about the others.
- **`novadev renumber feature <FEAT-NNNN-slug>` / `batch <batch>` / `todo <batch>/<NN-slug>`**
  moves the folders (a feature's test task and its archived rounds too) and rewrites every text
  file under `.novadev/`. `--to` names the number (a taken one is refused), `--by <actor>` records
  an "update" for every concept whose text changed, `--dry-run` changes nothing. The answer is
  JSON: `renumbered` with `moved`, `rewritten`, `unsure`, `outside`, `recorded`, `next`.
- **`novadev renumber clashes`** cures every clash with the default branch in one run; clashes
  with a sibling are answered under `left`, not decided.
- The lock this worktree holds on the batch or todo follows it (`working.md` and the registry
  entry). A lock in another worktree is left as it is.

## How it works

`src/numbers.ts` reads what each place holds (`holdingsHere` from files; `otherPlaces`: other
worktrees from their files, branches and the default branch's tip with `git ls-tree`), gives the
next free number (`freeFeatureId`, `freeBatchName`, `freeTodoNumber`) and finds the clashes
(`numberClashes`, `sharedTodoNumbers`, `auditNumbers` — called by `sync` and `doctor`). A worktree
is "this one" by containment, so a project below its repository's top works.

`src/renumber.ts` holds every text file of `.novadev/` in memory (`skills/`, `metrics/` and
`novadev.json` aside), replaces the number at token boundaries (`FEAT-00011` is another feature,
`<batch>/02-x-two` another todo), then moves the folders and writes what changed. **When two
owners of a number are already in one checkout**, a bare id cannot be told apart by its text:
only what certainly belongs to the one named is rewritten — its folders, and for a feature the
todos its `feature.md` names, its test plan lists, or whose gate names its test task — and every
other line with the bare number is answered under `unsure`, untouched.

`src/knowledge.ts` (`unrecordedChanges`) reads a feature folder that moved to another id as
renumbered, not deleted, and asks for the log entry of it until one is recorded.

It cannot see another clone or a branch that is only on a remote; for those the audit is the net.
Two allocations in the same instant can still take one number: there is no lock around "look,
then make the folder".

## Progress

- 2026-12-01 — built: clone-wide numbers, the audit in `sync` and `doctor`, `novadev renumber` (`2026-11-29_1/01-parallel-worktrees-same-numbers`)

## Open questions

- Remote-only branches and other clones are not looked at when a number is given out.
- A todo or batch renumber does not tell which lines of a merged batch mean which todo beyond `<batch>/NN`: the folder name is rewritten everywhere, the short ref only when one todo held the number.

---

The work that built it and the human test rounds that checked it: [work.md](work.md) ·
[tests.md](tests.md) — both derived by `novadev sync`.
