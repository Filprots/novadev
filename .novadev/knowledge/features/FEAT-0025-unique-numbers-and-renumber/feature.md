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
touches: [src/numbers.ts, src/renumber.ts, tests/numbers.test.ts, tests/renumber.test.ts, tests/tools/renumber-check.ts, tests/tools/make-clash.sh, tests/tools/audit-numbers.ts]
depends-on: [FEAT-0005, FEAT-0002, FEAT-0009]
supersedes: []
superseded-by: []
conflicts-with: []
sources:
  - resource: todo:2026-11-29_1/01-parallel-worktrees-same-numbers
generated: { by: claude-code/claude-fable-5-2-tester, at: 2026-12-01T16:47:33+01:00 }
stale_after: 2027-12-01T16:47:33+01:00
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
    something else: a PROBLEM there, so `sync --check` and the worktree gate fail before the merge
    — **but only while the task branch has not merged the default branch** (test round rev 1: after
    that merge nothing is said about a todo number or a batch name, the gate passes, and
    `novadev worktree merge` lands it; see *Known limits*);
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
- 2026-12-01 — test round rev 1, by a tester: passed with follow-ups. Every scenario passed as written; seven problems were found beyond the plan's steps and filed as batch `2026-12-01_2` (`2026-11-29_1/01-parallel-worktrees-same-numbers` confirmed). The tester's tools are in `tests/tools/` (`2026-12-01_1/01-test-tools-feat-0025`). The feature stays in-progress until `2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in` lands.

## Known limits

What the first test round saw, each with the todo that is to cure it. Until then:

- **Check before you merge the default branch in.** Once a task branch has merged the default
  branch (`novadev worktree sync`, `novadev worktree merge`, the merge queue), a todo number or a
  batch name held twice is no longer a PROBLEM there, `novadev renumber clashes` finds nothing,
  and the merge lands it. A feature id is still stopped, by the older "duplicate id" line, which
  names no command. Run `novadev sync --check` on the branch BEFORE that merge
  (`2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in`).
- **`--by` re-stamps.** Every concept that names the number gets a new `generated` and
  `stale_after`: a stale or drifted page is no longer listed, though nobody re-read it
  (`2026-12-01_2/02-renumber-by-restamps-pages-and-clears-stale-and`).
- **With two owners, a todo the feature page merely names counts as its own**, and the other
  owner's `**Feature:**` line is rewritten without a word
  (`2026-12-01_2/03-renumber-takes-a-todo-the-feature-page-names-as`).
- **With one owner, every bare mention is rewritten**, also a line that means something else (an
  old id of a repository that was merged in, text from before the number existed), and none is
  listed: read the pages under `recorded` after renumbering an old, widely named number
  (`2026-12-01_2/04-renumber-changes-lines-that-mean-something-else`).
- A worktree whose folder was deleted without `git worktree prune` hides its branch from the
  allocation (`2026-12-01_2/05-free-number-misses-branch-of-a-deleted-worktree`).
- The dry run of `clashes` names some files of a later clash at their path before the earlier
  renumbering; the log note of a renumbered feature always says "was held twice"
  (`2026-12-01_2/06-renumber-answers-dry-run-paths-and-held-twice-no`).
- A batch the default branch also has, renumbered in a worktree: the lock follows the new name,
  so in the other checkouts the same todo is free under the old name until the merge
  (`2026-12-01_2/07-renumber-batch-the-default-branch-also-has`).

## Open questions

- Remote-only branches and other clones are not looked at when a number is given out.
- A todo or batch renumber does not tell which lines of a merged batch mean which todo beyond `<batch>/NN`: the folder name is rewritten everywhere, the short ref only when one todo held the number.

---

The work that built it and the human test rounds that checked it: [work.md](work.md) ·
[tests.md](tests.md) — both derived by `novadev sync`.
