---
id: FEAT-0025-unique-numbers-and-renumber
created: 2026-12-01
updated: 2026-12-01
status: reviewed
verdict: passed-with-followups
revision: 2
last-tested: 2026-12-01
todos: 
feature: FEAT-0025
scope: novadev renumber and the clone-wide numbers on real project data and real worktrees
---

# Test plan — FEAT-0025-unique-numbers-and-renumber

<!-- LIVING document: one per feature. When new work changes this feature, REVISE the
     scenarios below (rewrite what moved, delete what no longer applies) and log it under
     "## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

**Why this needs a tester:** round rev 1 found seven defects. They are fixed (batch
`2026-12-01_2`, commit 641e74d; the rest of finding 7 in todo
`2026-12-01_3/01-renumber-todo-the-default-branch-also-has`). The builder's tests show each fix on
a small fixture project. They cannot show three things. (1) The same on a REAL tree: a knowledge
bundle with pages that are stale or drifted, pages that use a number for something else, hundreds
of records, a long log. (2) The flows as they are really run: `novadev worktree create`, `sync`,
`gate` and `merge`, with the merge rules a deployed project has. (3) That the changed rewrite — it
now LEAVES some lines and lists others — did not break what round rev 1 passed. Every fix changed
`src/numbers.ts` or `src/renumber.ts`, so the six scenarios of rev 1 are run again, each with the
case that failed then.

**Already verified automatically:** `bun test` on the branch with the default branch merged in —
870 tests, 0 fail (46 files). By finding: (1) `tests/numbers.test.ts`, "merging the default branch into the task branch
does not hide the clash" — a real `git merge main` in a fixture worktree, then the check, the cure,
a clean check; (2) `tests/renumber.test.ts` — with `--by`, `recorded` is the feature alone, the
stamps of a page that only mentions the number are byte for byte the same, `sync` asks for nothing;
(3) the two-owner test — a todo the feature page merely names is not rewritten, both lines are
under `unsure`; (4) the group "a line that is older than the thing renumbered"; (5) "a worktree
whose folder was deleted does not hide its branch"; (6) the clashes test — dry-run paths, the log
line whole; (7) "a batch another place shares is one batch", and for a todo the word in `next`.
The builder also ran two of your reproductions once: finding 1 with `make-clash.sh` (after
`git merge main` in beta the check fails, and `novadev worktree merge beta --yes` on main answers
"the checks failed on the merged result — nothing merged"), and FEAT-0009 renumbered with `--by`
on a copy of this repository (`novadev status` still says "1 stale"). Do not redo the fixture
tests; do run the real flows again — that is this round.

**Setup:** the branch is `same-numbers`, checked out at `/home/fil/_work/novadev-wt/same-numbers`.
Run the CLI under test as `bun /home/fil/_work/novadev-wt/same-numbers/bin/novadev.ts <command>`
from inside the project you test (never the linked `novadev`: that is the default branch).
**Every scenario runs on a throw-away COPY under a temp folder**, made with
`tests/tools/copy-project.sh <source> <new folder>` (it removes the remote, so the copy's default
branch is `main`, and it deploys the CLI under test). The copy also keeps the branch the source
was on (`same-numbers`) as a parked branch: scenarios 2 and 6 say where that matters. Never run a
writing command in a real project — `/home/fil/_work/novadev`, `/home/fil/_work/irrisketch`, their
worktrees, or any other. Real projects are read from only. Run every `bun test` in the memory box:
`systemd-run --user --scope -q -p MemoryMax=6G -p MemorySwapMax=0 timeout -s KILL 1500 <cmd>`.

**Tools:** all in `tests/tools/`, built in round rev 1 (wiki workflows, *Test*):
`copy-project.sh` (the copy, with `--worktrees N --branches M`), `make-clash.sh` (the clash two
clones would make: features `alpha-thing` and `beta-thing` with one id, todos `alpha-work` and
`beta-work` with one number in a batch of one name), `renumber-check.ts` (is a renumbering
complete, did nothing else change), `time-commands.ts`, `audit-numbers.ts` (read-only). The
evidence of rev 1 is in `.novadev/archive/2026/totest/FEAT-0025-unique-numbers-and-renumber/rev1-2026-12-01/test-results/`:
each follow-up brief in `.novadev/todos/2026-12-01_2/` names the file and the part that showed it.
MISSING, for you to judge: `renumber-check.ts` was written for the answer of rev 1 — it may not
know the key `read`, nor that a line under `unsure` is now also a line that was LEFT because it is
older than the thing renumbered. Extend it where it reports such a line as a defect.

## Revisions

- 2026-12-01 (rev 1) — first plan.
- 2026-12-01 (rev 1) — tested and reviewed by claude-code/claude-fable-5-2-tester: passed-with-followups. Every scenario passed as written; runs beyond the steps found seven problems, filed as batch 2026-12-01_2 (the first: after the default branch is merged into the task branch the clash is not seen, and `novadev worktree merge` lands it). For the next round: the missing tools now exist in `tests/tools/` (wiki workflows, *Test*); **Setup** is not enough as written — a clone keeps origin/HEAD, so novadev calls `same-numbers` the default branch until the remote is removed (`tests/tools/copy-project.sh` does it); scenario 3 should also be run with the default branch merged into `beta` before step 3 and with `novadev worktree merge`, and scenario 2 on a page that is stale or drifted.
- 2026-12-01 (rev 2) — the seven findings of rev 1 are fixed (commit 641e74d), and the rest of
  finding 7 (todo `2026-12-01_3/01`). Scenario 1: new step 5 (a deleted worktree folder).
  Scenario 2: expectations rewritten — `recorded` is the feature alone, the stamps of other pages
  stay, a stale and a drifted page stay listed, the new key `read`; the batch step is now a batch
  the copy alone has, and a shared batch is refused; new step 6 (the large real project again).
  Scenario 3: runs in two orders, with `novadev worktree merge`; dry run and real run name the same
  paths; a line older than the branch is left. Scenario 4: new step 4 (the page that merely names
  the other owner's todo). Scenario 5: the tool is in `tests/tools/` now; the real worktrees are
  no longer named here. Scenario 6: rewritten — a shared batch is refused, a batch of the worktree
  alone is renamed, a shared todo is renumbered with a word in `next`.
- 2026-12-01 (rev 2) — tested and reviewed by claude-code/claude-fable-5-2-tester: passed-with-followups. Every scenario passed as written, and the seven fixes hold on real trees and in the real flows (both orders, `novadev worktree merge`, the merge queue, a todo-only clash, the large real project). Runs beyond the steps found five things, filed as batch 2026-12-01_6 (the first: `renumber todo` takes no notice of who holds the todo — the judgement asked for in scenario 6, step 4, is in the gated todo's `ai_confirmed.md`). For the next round: scenario 1, step 3 needs `file-todo file … --new-batch` to see three batch names (a copy of this tree carries an open batch of today, which is reused); scenario 3: in order B the older "duplicate id" line is printed beside the PROBLEM line of the clash, and `make-clash.sh` makes a todo-number clash in a shared batch unless `--new-batch` is given; this repository's archive names the fixture (FEAT-0026, FEAT-0026-beta-thing), so `unsure` is 200–300 lines long on a copy of it (memory `this-archive-names-the-clash-fixture`); the tools know `read`, the stamps, two owners and a cure now, and `tests/tools/numbers-crosscheck.ts` is a second opinion on the audit.

## Scenario 1 — Three worktrees take three numbers; a deleted worktree folder does not hide its branch

**Priority:** critical
**Steps:**
1. `tests/tools/copy-project.sh /home/fil/_work/novadev-wt/same-numbers <temp>/s1`.
2. In the copy: `novadev worktree create one`, `novadev worktree create two`,
   `novadev worktree create three`.
3. In each worktree: `novadev features --new <a different slug>`, then file one todo with
   `novadev file-todo file <payload.json>`. Commit nothing between them.
4. In the copy's main checkout: `novadev features --new fourth` and `novadev new x`.
5. Commit in worktree `one`. Delete its folder with `rm -rf` (no `git worktree prune`);
   `git worktree list` shows it as prunable. In the main checkout:
   `novadev features --new after-delete`.

**Expect (pass):** four different feature ids, each one past the last (FEAT-0026, 0027, 0028,
0029 if the copy starts with 25 features); three different batch names of today in the three
worktrees and a fourth for `novadev new`; `novadev sync --check` in each worktree says nothing
about a number held twice. Step 5 gives the id after the highest of all — not the id that
worktree `one` took.
**Watch for (fail):** two worktrees with the same feature id or the same batch name; in step 5
the id of the deleted worktree's feature given out again; an id that skips for no reason; an error
or a stack trace; a command that takes seconds.

## Scenario 2 — Renumber a real feature, batch and todo: the tree stays whole, and no other page is re-stamped

**Priority:** critical
**Steps:**
1. A fresh copy `s2` of this branch. Before anything else, plant two pages and commit:
   set `stale_after: 2026-06-01T00:00:00+02:00` in
   `knowledge/features/FEAT-0015-todo-command/feature.md` (it names FEAT-0009), and make another
   page that names FEAT-0009 drifted the way rev 1 did (its brief:
   `2026-12-01_2/02-renumber-by-restamps-pages-and-clears-stale-and`). Note what `novadev sync`,
   `novadev status` and `novadev knowledge --drifted` say about both. Save the frontmatter of every
   concept that names FEAT-0009.
2. `novadev renumber feature FEAT-0009-todo-filing --dry-run`: keep the answer;
   `git status --porcelain` is empty.
3. `novadev renumber feature FEAT-0009-todo-filing --by <your actor>`, then `novadev sync`. Run
   `renumber-check.ts`. Read by eye: the lines under `read`, the knowledge log's new entries, one
   record that named `FEAT-0009`.
4. Commit. File a batch of two todos in the copy (`novadev file-todo file <payload> --new-batch`),
   commit, then `novadev renumber batch <that batch> --by <your actor>`, `novadev sync`, checker,
   commit.
5. `novadev renumber batch <a batch that was in todos/ when the copy was made>`. Then
   `git branch -D same-numbers` in the copy and the same command again.
6. `novadev renumber todo <a todo of an open batch> --by <your actor>`, `novadev sync`, checker.
7. The large real project of rev 1's third pass (its evidence file names it), copied the same
   way: count the concepts per `generated` author and the stale and drifted lists; renumber one
   feature that many pages name, with `--by`; `novadev sync`; count again; read `read`.

**Expect (pass):** the dry run names the folders and files the real run changes, and changes
nothing. After the feature run: `recorded` is ONE path — the renumbered feature; the log gained
ONE entry, "Renumbered: FEAT-0009-todo-filing is now <new folder> (`novadev renumber feature`)."
with nothing after it; every other concept that named FEAT-0009 has the same `generated`,
`verified` and `stale_after` as before, byte for byte; the two planted pages are listed as stale
and as drifted exactly as before; `novadev sync` lists no PROBLEMS and no "since the last commit"
action; `read` lists the changed lines of wiki pages, memories and other features' pages, and
each line listed really changed. The feature's `work.md` lists the same todos and commits.
After the batch run (step 4): `recorded` is empty, the log has no new entry, `sync` asks for none.
Step 5, first call: refused — "<batch> is also on branch same-numbers, with the same todos (…): it
is one batch, and renaming it here would split it. …", and nothing moved; after the branch is
deleted the batch is renamed. Step 7: the counts of stale and drifted concepts, and of concepts
per `generated` author, are the same before and after, the renumbered feature aside; `read` holds
at most 40 lines and then one line that says more changed.
**Watch for (fail):** a page that is no longer listed as stale or drifted; a `generated` stamp
that names you on a page you did not write; `novadev sync` asking for an "update" of a page that
only had its number replaced; a line under `read` that did not change, or a changed line of a wiki
page that `read` does not list (below the limit of 40); a broken link or a "does not exist"
problem; a mention of the old number left behind outside `unsure`; `FEAT-00090`-like longer
numbers or other batches of the same day touched; files changed outside `.novadev/`.

## Scenario 3 — The clash, in both orders: the gate fails, `novadev worktree merge` refuses, the cure is complete

**Priority:** critical
**Steps:**
1. A fresh copy `s3`; `tests/tools/make-clash.sh <copy> <your actor>`.
2. Order A — beta has NOT merged main. In `beta`: `novadev sync --check` and
   `novadev worktree gate beta`.
3. Order B — a second fresh copy `s3b` with `make-clash.sh`; in `beta`: `git merge main`,
   `novadev sync --after-merge`; then `novadev sync --check`, `novadev worktree gate beta`,
   `novadev renumber clashes --dry-run`. Then in the copy's main checkout:
   `novadev worktree merge beta --yes`. Note `git log -1` of `main` before and after.
4. Order B again in a third copy `s3c`, with a todo-only clash (rev 1's reproduction in
   `2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in`: `alpha-work` filed and merged,
   `beta-work` made by hand with the same number, both recorded), and `novadev worktree merge`.
   If the copy can run the merge queue (`novadev worktree queue …`, see `novadev help`), send beta
   through it once as well.
5. In `s3` (order A) and in `s3b` (order B), in `beta`: `novadev renumber clashes --dry-run`, then
   `novadev renumber clashes --by <your actor>`, `novadev sync`, commit, `novadev sync --check`,
   `novadev worktree gate beta`. Compare the paths of the two answers. Compare this test plan in
   the copy (`.novadev/totest/FEAT-0025-unique-numbers-and-renumber/test-plan.md`, the line of
   scenario 1 that says "FEAT-0026, 0027, 0028") with what it was before.
6. `novadev worktree merge beta --yes` from the main checkout, then `novadev sync --check` on
   `main`.

**Expect (pass):** steps 2, 3 and 4: the check and the gate FAIL in both orders, with one PROBLEM
line per clash that names both owners and the command; nothing says "share the number" for a pair
that is already said as a PROBLEM. `novadev worktree merge beta --yes` answers "the checks failed
on the merged result — nothing merged", and `main` is at the same commit as before. Step 5: the
dry run and the real run name the same folders and the same file paths (a file of a later
renumbering is named where it will be, never under the feature's old folder); the line of this
plan is unchanged and is listed under `unsure`; the gate passes. Step 6: the merge lands; `main`
has two features with two ids and two todos with two numbers (or two batches), no "duplicate id",
no "share the number"; `novadev todo show <batch>/<NN>` names one todo.
**Watch for (fail):** the gate passing in step 3 or 4; `worktree merge` or the queue landing a
number held twice; `renumber clashes` answering that there is nothing to do while the check
fails; a path in the dry run that the real run names differently; the example line of this plan
rewritten to the new id; beta's records pointing at alpha's feature after the merge; a merge
conflict in a file novadev rewrote.

## Scenario 4 — The clash already merged: only what is certain follows, also when a page names the other owner's todo

**Priority:** critical
**Steps:**
1. A fresh copy `s4` with `make-clash.sh`; merge `beta` into `main` WITHOUT renumbering
   (`git merge`; ignore the failed check).
2. On `main`: `novadev sync` (expect the "duplicate id" problem), then
   `novadev renumber feature <beta's folder> --by <your actor>` and
   `novadev renumber todo <batch>/<beta's todo folder> --by <your actor>`.
3. Read every line under `unsure` in both answers, and the files it names.
4. A second copy `s4b`, the same up to step 1. Before step 2 add one sentence to beta's
   `feature.md` — "Not to be confused with the alpha thing of `<batch>/<alpha's todo folder>`." —
   and commit. Then step 2, with `--dry-run` first.

**Expect (pass):** beta's own folders, its test task and the records that certainly are beta's
carry the new number; alpha's folders and records are byte for byte the same — in step 4 too:
alpha's `ai_completed.md` is under `unsure`, not under `rewritten`, and its `**Feature:**` line is
untouched. Every line under `unsure` really holds a bare number that could mean either; after you
correct the `unsure` lines by hand and run `novadev sync`, the tree has no PROBLEMS.
**Watch for (fail):** one of alpha's records rewritten; a line of beta's that is certain but was
left and not listed; `unsure` flooded with derived files (`index.md`, `work.md`, `tests.md`).

## Scenario 5 — What the audit costs and says in a clone with many worktrees

**Priority:** normal
**Steps:**
1. `tests/tools/copy-project.sh <this branch> <temp>/s5 --worktrees 40 --branches 20`.
2. `tests/tools/time-commands.ts`: `novadev sync --check`, `novadev doctor` and
   `novadev file-todo plan` in one of the worktrees, with the CLI under test and with the default
   branch's CLI (`bun /home/fil/_work/novadev/bin/novadev.ts`), three runs each. Time
   `novadev renumber clashes --dry-run` and one `novadev renumber feature … --dry-run` there too.
3. Read-only, on the real clone `/home/fil/_work/irrisketch`:
   `bun tests/tools/audit-numbers.ts /home/fil/_work/irrisketch`.

**Expect (pass):** the CLI under test adds well under one second to each command in the copy
(rev 1 measured 92–125 ms; the default branch's CLI now has `totest --round` only, not the
numbers); a dry run answers in about a second or less. On the real clone the audit names only
real clashes, each once. On 2026-12-01 the builder saw two problems (two worktrees, each with a
todo number that `main` gave to another todo) and two notes on `main`; the clone moves on, so open
every folder it names and confirm it is real.
**Watch for (fail):** several seconds added; a clash reported once per sibling worktree; a
"clash" between a folder and its own renamed self; a real duplicate it does not report.

## Scenario 6 — A batch or a todo the default branch also has; locks follow what is renamed

**Priority:** critical
**Steps:**
1. A fresh copy `s6`. On `main`: file two todos in one batch, commit.
   `novadev worktree create w --todo <batch>/<first todo>`, and in it
   `novadev work start <batch>/<first todo> --agent <your actor>` with one waypoint.
2. In the worktree: `novadev renumber batch <batch>`. Then on `main`: `novadev todo list`,
   `novadev status`, and `novadev work start <batch>/<first todo> --agent <another actor>`.
3. In the worktree: file a batch of two todos THERE (`novadev file-todo file <payload>
   --new-batch`), commit, `novadev work start` on one of them, then
   `novadev renumber batch <that batch>`; `novadev status` there and on `main`,
   `novadev worktree mr w`, a waypoint and `novadev work stop` on the new ref.
4. In the worktree: `novadev renumber todo <batch>/<first todo>` (the todo `main` also has, under
   the lock of step 1). Read `next` in the answer. Then on `main`: `novadev todo list` and
   `novadev status`.

**Expect (pass):** step 2: refused — "<batch> is also on the default branch main, with the same
todos (…): it is one batch, and renaming it here would split it. Renumber the todo that clashes
instead: `novadev renumber todo <batch>/<folder>`."; nothing moved; on `main` the todo is in work
under the worktree's lock, and the second `work start` is not taken. Step 3: the batch only the
worktree has is renamed; both checkouts show the lock under the new name and nothing under the
old; the merge request text names the new ref; the waypoint and the stop work on it. Step 4: the
todo is renumbered, the lock follows, and `next` holds one line that names the default branch and
says the todo keeps its old number there until the merge and that a lock on the one name does not
guard the other.
**Watch for (fail):** step 2 renaming the batch; a lock left under an old name ("abandoned"
later); the stop refused; in step 4 no word in the answer about the default branch — and say in
your result what `main` shows for that todo after step 4: the builder chose a word in the answer
over a refusal there (the todo's record says why), and your reading of whether that is enough is
wanted.

## Out of scope

- Another clone, and a branch that exists only on a remote: novadev does not look there when it
  gives a number out. Only the audit after a fetch or a merge covers them.
- Two allocations in the same instant (no lock around "look, then make the folder").
- Renumbering an archived batch or todo: refused by design.
- Files outside `.novadev/`: never rewritten, only listed under `outside`.
- A feature that is old itself, renumbered where no branch point helps (on the default branch): a
  bare mention that meant something else is rewritten too. That is a known limit; `read` is the
  answer to it, and scenario 2 checks `read`.
- The rare forms `FEAT-0009_x`, `FEAT-0009a` and `<batch>/1`: listed in the feature's open questions.
