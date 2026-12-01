---
id: FEAT-0025-unique-numbers-and-renumber
created: 2026-12-01
updated: 2026-12-01
status: reviewed
verdict: passed-with-followups
revision: 1
last-tested: 2026-12-01
todos:
feature: FEAT-0025
scope: novadev renumber and the clone-wide numbers on real project data and real worktrees
---

# Test plan — FEAT-0025-unique-numbers-and-renumber

<!-- LIVING document: one per feature. When new work changes this feature, REVISE the
     scenarios below (rewrite what moved, delete what no longer applies) and log it under
     "## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

**Why this needs a tester:** the builder's tests run on small fixture projects written for the
test. They cannot show three things. (1) What `novadev renumber` does to a REAL project tree —
hundreds of records, a knowledge log with many entries, archived batches, feature pages that
link to each other — where one missed or wrong rewrite shows as a `novadev sync` problem or a
changed meaning. (2) The flow as builders really run it: worktrees made with
`novadev worktree create`, locks held, the worktree gate, then real merges into the default
branch. (3) What the audit costs and says in a clone with dozens of worktrees.

**Already verified automatically:** `bun test` — 847 tests, 0 fail (45 files) on the branch.
`tests/numbers.test.ts` (16): three worktrees get three feature ids; batches and todo numbers
across worktrees; a parked branch counts; a project below the repository top; outside git nothing
changes; every audit line word for word; a renamed folder and a merged default branch are no
clash. `tests/renumber.test.ts` (18): feature, batch and todo with one owner and with two;
`--to`, `--by`, `--dry-run`; locks follow; `clashes` then a real merge in a fixture. Read-only on
the real projects: `status`, `todo list`, `file-todo plan`, `features` answer the same as the live
CLI in IRRIS `_ecosystem` and in the IRRISketch main checkout; `doctor` there differs by two new
notes (two real batches where two todos share a number). Do not redo these.

**Setup:** the branch is `same-numbers`, checked out at `/home/fil/_work/novadev-wt/same-numbers`.
Run the CLI under test as `bun /home/fil/_work/novadev-wt/same-numbers/bin/novadev.ts <command>`
from inside the project you test (never the linked `novadev`: that is the default branch).
**Every scenario runs on a throw-away COPY under a temp folder.** Make each copy with
`git clone --no-hardlinks <source> <temp>/<name>` (then `git worktree add`, or
`novadev worktree create`, inside the copy). Never run a writing command in a real project —
`/home/fil/_work/novadev`, `/home/fil/_work/irrisketch`, their worktrees, or any other. Real
projects are read from only. Run every `bun test` in the memory box:
`systemd-run --user --scope -q -p MemoryMax=6G -p MemorySwapMax=0 timeout -s KILL 1500 <cmd>`.

**Tools:** `tests/helpers.ts` (`project()`, `todo()`, `feature()`, `git()`, `commitAll()`,
`run()`) builds fixture projects and runs the real CLI; `tests/numbers.test.ts` has `clone(n)` —
a project in git with n worktrees. MISSING, for you to build: a script that makes the throw-away
copy of a real project and its worktrees; a checker that proves a renumbering is complete (no
mention of the old number is left under `.novadev/` outside what `unsure` listed; `novadev sync`,
`novadev doctor` and `novadev links` are clean; each feature's derived `work.md` lists the same
todos and commits before and after, under the new id); a timer for scenario 5.

## Revisions

- 2026-12-01 (rev 1) — first plan.
- 2026-12-01 (rev 1) — tested and reviewed by claude-code/claude-fable-5-2-tester: passed-with-followups. Every scenario passed as written; runs beyond the steps found seven problems, filed as batch 2026-12-01_2 (the first: after the default branch is merged into the task branch the clash is not seen, and `novadev worktree merge` lands it). For the next round: the missing tools now exist in `tests/tools/` (wiki workflows, *Test*); **Setup** is not enough as written — a clone keeps origin/HEAD, so novadev calls `same-numbers` the default branch until the remote is removed (`tests/tools/copy-project.sh` does it); scenario 3 should also be run with the default branch merged into `beta` before step 3 and with `novadev worktree merge`, and scenario 2 on a page that is stale or drifted.

## Scenario 1 — Three worktrees from `novadev worktree create` take three numbers

**Priority:** critical
**Steps:**
1. Clone `/home/fil/_work/novadev-wt/same-numbers` into a temp folder (the copy is on branch
   `same-numbers`; make a branch `main` there from it and check it out, so the copy has a default
   branch).
2. In the copy: `novadev worktree create one`, `novadev worktree create two`,
   `novadev worktree create three` (see `novadev help` for the options it needs).
3. In each worktree: `novadev features --new <a different slug>`, then file one todo with
   `novadev file-todo file <payload.json>`. Commit nothing between them.
4. In the copy's main checkout: `novadev features --new fourth` and `novadev new x`.

**Expect (pass):** four different feature ids, each one past the last (FEAT-0026, 0027, 0028,
0029 if the copy starts with 25 features); three different batch names of today in the three
worktrees and a fourth for `novadev new`; `novadev sync --check` in each worktree says nothing
about a number held twice.
**Watch for (fail):** two worktrees with the same feature id or the same batch name; an id that
skips for no reason; an error or a stack trace from `features --new` or `file-todo`; a command
that takes seconds.

## Scenario 2 — Renumber a real feature, a real batch and a real todo of this repository

**Priority:** critical
**Steps:**
1. In a fresh copy (as in scenario 1), note for `FEAT-0009-todo-filing`: the todos and commits
   its `work.md` lists, and every file under `.novadev/` that names `FEAT-0009`.
2. `novadev renumber feature FEAT-0009-todo-filing --dry-run`: keep the answer. Check that
   `git status --porcelain` is empty.
3. `novadev renumber feature FEAT-0009-todo-filing --by <your actor>`, then `novadev sync`.
4. Run your checker. Read the diff of three files by eye: a record that named `FEAT-0009`, the
   knowledge log, and another feature's page that linked to it.
5. Commit. Then `novadev renumber batch 2026-11-12_1 --by <your actor>`, `novadev sync`, checker,
   commit. Then `novadev renumber todo <a todo of an open batch> --by <your actor>`, `novadev sync`,
   checker.

**Expect (pass):** the dry run names the same folders and files the real run changes, and
changes nothing. After each run: the folder has the new number; no file under `.novadev/` names
the old one; `novadev sync` lists no PROBLEMS and no "since the last commit" action;
`novadev sync --check`, `novadev doctor` and `novadev links` pass; the feature's `work.md` lists
the same todos and commits as before; the knowledge log has one "Update" entry per concept the
answer lists under `recorded`, and its older entries about the feature now link the new folder;
`FEAT-00090`-like longer numbers, other batches of the same day (`2026-11-12_10`) and other todos
are untouched.
**Watch for (fail):** a broken link or a "does not exist" problem in `sync`; a mention of the old
number left behind, or a wrong one changed; the feature reported as deleted; a todo that dropped
out of `work.md`; a stamp (`generated`, `verified`) lost on a page that only mentioned the number;
files changed outside `.novadev/`.

## Scenario 3 — The clash as it happened: two branches, one number, cured before the merge

**Priority:** critical
**Steps:**
1. In a fresh copy with default branch `main`: `novadev worktree create alpha` and
   `novadev worktree create beta`.
2. Make the clash the way two CLONES would (novadev itself no longer makes it): in `alpha`, make
   a feature with `novadev features --new alpha-thing`, fill and record it, add a todo with a
   record that names it, commit, and merge `alpha` into `main` (plain `git merge`, then
   `novadev sync --after-merge`). In `beta`, BEFORE merging main, make by hand a feature folder
   with the SAME id and another slug (copy alpha's and edit it), a todo in a batch of the SAME name
   as alpha's with the same number, records that name the id, and a test task for it
   (`novadev totest --new`), then commit.
3. In `beta`: `novadev sync --check` and `novadev worktree gate beta`.
4. In `beta`: `novadev renumber clashes --dry-run`, then `novadev renumber clashes --by <your actor>`,
   `novadev sync`, commit, `novadev sync --check`, `novadev worktree gate beta`.
5. Merge `beta` into `main`, `novadev sync --after-merge`, `novadev sync --check` on `main`.

**Expect (pass):** step 3 fails with one PROBLEM line per clash that names both owners and the
command; step 4's dry run lists every clash and changes nothing; after the real run the gate
passes; after step 5 `main` has two features with two ids, two batches (or two todos with two
numbers), no "duplicate id", no "share the number", and `novadev todo show <batch>/<NN>` names
one todo.
**Watch for (fail):** the gate passing in step 3; a clash that `clashes` leaves; beta's records
pointing at alpha's feature after the merge; a merge conflict in a file novadev rewrote.

## Scenario 4 — The clash already merged: what is certain is rewritten, the rest is listed

**Priority:** normal
**Steps:**
1. As scenario 3 up to step 2, but merge `beta` into `main` WITHOUT renumbering (use
   `git merge`; ignore the failed check).
2. On `main`: `novadev sync` (expect the "duplicate id" problem), then
   `novadev renumber feature <beta's folder> --by <your actor>` and
   `novadev renumber todo <batch>/<beta's todo folder> --by <your actor>`.
3. Read every line under `unsure` in both answers, and the files it names.

**Expect (pass):** beta's own folders, its test task and the records that certainly are beta's
carry the new number; alpha's are untouched; every line under `unsure` really holds a bare number
that could mean either; no line that could mean either was changed; after you correct the
`unsure` lines by hand and run `novadev sync`, the tree has no PROBLEMS.
**Watch for (fail):** one of alpha's records rewritten; a line of beta's that is certain but was
left and not listed; `unsure` flooded with derived files (`index.md`, `work.md`, `tests.md`).

## Scenario 5 — What the audit costs and says in a clone with many worktrees

**Priority:** normal
**Steps:**
1. In a fresh copy, make 40 worktrees on 40 branches (a loop of `git worktree add`), and 20 more
   branches that no worktree has checked out.
2. Time `novadev sync --check`, `novadev doctor` and `novadev file-todo plan` in one of the
   worktrees with the CLI under test, and with the default branch's CLI
   (`bun /home/fil/_work/novadev/bin/novadev.ts`), three runs each.
3. Read-only, on the real clone `/home/fil/_work/irrisketch` (38 worktrees): run
   `bun <scratch>/audit-numbers.ts /home/fil/_work/irrisketch` if the builder's script is still at
   `/tmp/claude-1000/-home-fil--work-novadev/9eadf8b5-c237-4205-894f-b5daf986fdc4/scratchpad/audit-numbers.ts`,
   or write the same: call `auditNumbers(root)` of `src/numbers.ts` for each worktree and print
   what it answers. It reads files and asks git; it writes nothing.

**Expect (pass):** the new CLI adds well under one second to each command in the copy; on the
real clone the audit names only real clashes — the builder saw 2 problems (worktrees
`<worktree 1>` and `<worktree 2>`, each a todo number that `main` gave to
another todo) and 2 notes on `main` (two batches where two todos share a number). Open the
folders it names and confirm each is real.
**Watch for (fail):** several seconds added; a clash reported once per sibling worktree; a
"clash" between a folder and its own renamed self; a real duplicate it does not report.

## Scenario 6 — Locks and the worktree's own records follow a renumbered batch

**Priority:** normal
**Steps:**
1. In a fresh copy: file two todos, commit, `novadev worktree create w --todo <batch>/<todo>`,
   and in it `novadev work start <batch>/<todo> --agent <your actor>` with one waypoint.
2. In the worktree: `novadev renumber batch <batch>`, then `novadev status` there and in the
   copy's main checkout, `novadev worktree mr w`, `novadev work waypoint` on the new ref, and
   `novadev work stop` on the new ref.

**Expect (pass):** both checkouts show the lock under the new batch name and nothing under the
old; the merge request text names the new ref; the waypoint and the stop work on the new ref.
**Watch for (fail):** a lock left under the old name ("abandoned" later); the stop refused; the
main checkout still showing the old batch in work.

## Out of scope

- Another clone, and a branch that exists only on a remote: novadev does not look there when it
  gives a number out. Only the audit after a fetch or a merge covers them.
- Two allocations in the same instant (no lock around "look, then make the folder").
- Renumbering an archived batch or todo: refused by design.
- Files outside `.novadev/`: never rewritten, only listed under `outside`.
