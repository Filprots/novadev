---
id: FEAT-0025-unique-numbers-and-renumber
created: 2026-12-01
updated: 2026-12-02
status: awaiting-test
verdict: 
revision: 3
last-tested: 2026-12-01
todos: 2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks, 2026-12-01_6/02-renumber-two-owners-rewrites-older-lines, 2026-12-01_6/03-renumber-read-misses-changed-knowledge-lines, 2026-12-01_6/04-numbers-small-things-of-round-rev-2, 2026-12-01_6/05-worktree-gate-shows-the-end-of-the-failed-check, 2026-12-01_4/01-sync-held-heading-says-the-whole-grace-period
feature: FEAT-0025
scope: novadev renumber and the clone-wide numbers on real project data and real worktrees
---

# Test plan — FEAT-0025-unique-numbers-and-renumber

<!-- LIVING document: one per feature. When new work changes this feature, REVISE the
     scenarios below (rewrite what moved, delete what no longer applies) and log it under
     "## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

**Why this needs a tester:** round rev 2 found five things beyond its plan (batch `2026-12-01_6`);
they are fixed in commit 1cafc18, with the heading of held batches in `novadev sync`
(`2026-12-01_4/01`). The builder's tests show each fix on a small fixture project. They cannot
show three things. (1) Locks as sessions really hold them: worktrees from `novadev worktree
create`, a holder in one worktree and a second session in another, `status` and `todo list` in
the main checkout, a lock a dead worktree left behind. (2) The changed rewrite on a REAL tree: old
text that names a new folder (the archived evidence of this very repository does), `read` over a
knowledge bundle with a hundred pages. (3) That the gate, the merge and the queue now say why they
failed, in the flows where rev 2 saw that they did not.

**Already verified automatically:** `bun test` — 882 tests, 0 fail (46 files). By finding:
(1) `tests/renumber.test.ts`, group "a todo in work has one lock, on one name" — the three
refusals whole, the holder's own todo renumbered with its lock, and `clashes` with a refusal under
`left`; (2) "with both owners of a number in the checkout, a line from before the branch is still
left"; (3) `read` whole for a batch and a todo, and "read names every changed page"; (4) "with the
default branch merged in first, the dry run still says every path and quotes every line as the
real run does", "a deleted worktree that was on a detached HEAD", and no "duplicate id" beside the
audit's line; (5) `tests/worktree.test.ts`, group "a gate that fails on a check says why";
the heading: `tests/sync.test.ts`. Do not redo these; run the real flows.

**Setup:** the branch is `numbers-followups`, checked out at
`/home/fil/_work/novadev-wt/numbers-followups`. Run the CLI under test as
`bun /home/fil/_work/novadev-wt/numbers-followups/bin/novadev.ts <command>` from inside the project
you test (never the linked `novadev`: that is the default branch, without these fixes).
**Every scenario runs on a throw-away COPY under a temp folder**, made with
`tests/tools/copy-project.sh <source> <new folder>` (it removes the remote, so the copy's default
branch is `main`, and it deploys the CLI under test; the copy keeps the branch the source was on
as a parked branch). Never run a writing command in a real project — the main clone of this
repository, a real clone of another project, their worktrees. Real projects are read from only.
Run every `bun test` in the memory box:
`systemd-run --user --scope -q -p MemoryMax=6G -p MemorySwapMax=0 timeout -s KILL 1500 <cmd>`.
This repository is public: write no name of another project's worktrees, branches, batches, todos
or features into a result (memory `this-repository-is-public-no-names-of-other-projects`).

**Tools:** all in `tests/tools/` (wiki workflows, *Test*): `copy-project.sh`, `make-clash.sh`
(`--new-batch`, `--todo-only`), `renumber-check.ts` (`baseline`, `check`, `compare`),
`time-commands.ts`, `audit-numbers.ts`, `numbers-crosscheck.ts`. The evidence of rev 2 is in
`.novadev/archive/2026/totest/FEAT-0025-unique-numbers-and-renumber/rev2-2026-12-01/test-results/`;
each brief in `.novadev/todos/2026-12-01_6/` names the file and the part that showed its finding.
TO BRING UP TO DATE, by you: `renumber-check.ts` expects "every changed line under `read`, up to
40" and no `read` from a batch or a todo. Now a batch and a todo answer `read`, every changed page
is named, and an entry with line 0 says how many more lines of a page changed. The wiki's
paragraph about the tool says the old rule too.

## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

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
- 2026-12-02 (rev 3) — the five findings of rev 2 are fixed (commit 1cafc18), and the heading of
  held batches (`2026-12-01_4/01`). Scenario 1: new step 6 (a detached worktree that is gone).
  Scenario 2: a batch and a todo answer `read`; the limit is spent page by page; the batch step on
  the large real project is new. Scenario 3: older lines are left in BOTH orders; the dry run
  equals the real run, text too; one PROBLEM line per clash; the gate and the queue quote it.
  Scenario 4: the "duplicate id" line names a command. Scenario 5: unchanged, shorter. Scenario 6:
  rewritten — a todo in work is refused (two cases), the holder's own todo is renumbered,
  `clashes` goes on past a refusal, a lock a dead worktree left. New: scenario 7 (the heading).

## Scenario 1 — New numbers: three worktrees, a deleted worktree, a deleted worktree on a detached HEAD

**Priority:** normal
**Steps:**
1. `tests/tools/copy-project.sh /home/fil/_work/novadev-wt/numbers-followups <temp>/s1`.
2. `novadev worktree create one`, `two`, `three`; in each `novadev features --new <a slug>` and one
   filed todo (`--new-batch`). In the main checkout `novadev features --new fourth`.
3. Commit in worktree `one`; `rm -rf` its folder (no `git worktree prune`); in the main checkout
   `novadev features --new after-delete`.
4. `git worktree add --detach <folder> main`; in it `novadev features --new in-detached`; commit;
   `rm -rf <folder>`; `git worktree list` shows it as detached and prunable. In the main checkout
   `novadev features --new after-detached-delete`, `novadev file-todo plan`, and a filed todo.

**Expect (pass):** every id is one past the highest of all; step 3 and step 4 never give out again
the id a deleted worktree's commit holds; no command says a number is held twice; no stack trace.
**Watch for (fail):** in step 4 the detached worktree's id given out again (rev 2 saw that); a
slow command (seconds); an error because a worktree's folder is missing.

## Scenario 2 — `read`: a batch and a todo answer it, and every changed page is named

**Priority:** critical
**Steps:**
1. A fresh copy `s2`; `git branch -D` the parked branch (a batch it shares is refused otherwise).
2. `novadev renumber batch <a batch in todos/ that knowledge pages name> --dry-run`, then the real
   run, `novadev sync`, `renumber-check.ts` (brought up to date), commit.
3. `novadev renumber todo <a todo that knowledge pages name> --to <a free number>`, `novadev sync`,
   checker, commit.
4. rev 2's reproduction of the limit (brief `2026-12-01_6/03`): 45 lines "- row N: covered by
   FEAT-0009." in one feature page and one line in `knowledge/wiki/conventions.md` that uses the id
   for something else; commit; `novadev renumber feature FEAT-0009 --dry-run`.
5. On a copy of the large real project of rev 2 (its evidence says which): `novadev renumber batch
   <a batch many knowledge pages name> --dry-run`, and the feature run of rev 2 again.

**Expect (pass):** steps 2 and 3: the answer has `read`, with every knowledge page whose text
changed (the log, derived `index.md`/`work.md`/`tests.md` and the renumbered thing's own files
aside), and `next` says to read it. Step 4: `read` names BOTH pages — the wiki line is there; the
feature page has its first lines and one entry with `line: 0` and "… and N more changed line(s) in
this page"; the lines with a real line number are at most 40. Step 5: every changed page of the
bundle is named at least once under `read`; pages with more than one changed line say how many
more. Each line listed really changed, and the dry run lists what the real run lists.
**Watch for (fail):** a changed knowledge page that `read` does not name; an entry whose line did
not change; the count in "N more" wrong; `read` so long that it is useless (say how long it was on
the large project, and whether a person could act on it); a batch or todo run without `read`.

## Scenario 3 — The clash in both orders: the same lines are left, the dry run is the real run, and the gate says why

**Priority:** critical
**Steps:**
1. Two fresh copies `s3` and `s3b`, each with `tests/tools/make-clash.sh <copy> <your actor>`.
2. Order A (`s3`): in `beta`, `novadev sync --check`, `novadev worktree gate beta`, and from the
   main checkout `novadev worktree merge beta --yes`; `novadev worktree queue add beta`,
   `novadev worktree queue run`, `novadev worktree queue list`.
3. Order B (`s3b`): in `beta` `git merge main`, `novadev sync --after-merge`; then the same
   commands as step 2.
4. In both: `novadev renumber clashes --dry-run > dry.json`, then
   `novadev renumber clashes --by <your actor> > real.json`;
   `bun tests/tools/renumber-check.ts compare dry.json real.json`; `git diff --stat -- .novadev/archive`
   and `git diff --stat -- .novadev/todos/2026-12-01_2`; `novadev sync`; commit; the gate; the merge.

**Expect (pass):** steps 2 and 3: the check and the gate fail, with ONE PROBLEM line per number
held twice ("2 problem(s)" for the feature and the todo — no "duplicate id" line beside the
audit's). `worktree gate`, `worktree merge` and `queue run` PRINT those PROBLEM lines, each with
its command, before the last lines of the check; `queue list` keeps the first of them in its
reason. Nothing is merged. Step 4: in BOTH orders no file under `.novadev/archive/` and no brief
of batch `2026-12-01_2` changes — the lines that name `FEAT-0026-beta-thing` there are older than
the branch, and are listed under `unsure` (in order B last, with a count in `next`). `compare`
finds no difference between the dry run and the real run: folders, paths, mentions, and the TEXT
of every `unsure` and `read` line. After the cure the gate passes and the merge lands two ids and
two numbers.
**Watch for (fail):** a changed file of the archive in either order (rev 2: 85 lines in 7 files in
order B); a line of the dry run quoted with the old id; two PROBLEM lines for one feature; a gate
that fails and shows only "WAITING ON A TESTER" and a count; a queue reason without the problem; a
clash that gets through the merge or the queue.

## Scenario 4 — The clash already merged, on the default branch: what is certain follows, and `sync` names a command

**Priority:** normal
**Steps:**
1. A fresh copy `s4` with `make-clash.sh`; merge `beta` into `main` WITHOUT renumbering
   (`git merge`; ignore the failed check).
2. On `main`: `novadev sync` and `novadev doctor`. Then
   `novadev renumber feature <beta's folder> --by <your actor>` and
   `novadev renumber todo <batch>/<beta's todo folder> --by <your actor>`; read `unsure`.

**Expect (pass):** step 2: one PROBLEM line for the two features — "duplicate id … (also …) — one
of the two takes another id: `novadev renumber feature <folder>`" — and the command it names
works. After it: beta's own folders, its test task and its certain records carry the new number;
alpha's are byte for byte the same; every line under `unsure` holds a bare number that could mean
either. (On the default branch no branch point helps: here the whole folder name IS rewritten in
old lines too. That is the known limit, not a failure.)
**Watch for (fail):** the "duplicate id" line without a command, or said twice; one of alpha's
records rewritten.

## Scenario 5 — What the audit costs, and what it says on the real clone

**Priority:** normal
**Steps:**
1. `tests/tools/copy-project.sh <this branch> <temp>/s5 --worktrees 40 --branches 20`;
   `tests/tools/time-commands.ts` against the default branch's CLI, three runs; time one
   `novadev renumber todo … --dry-run` (it reads the lock registry now) and one
   `novadev renumber clashes --dry-run`.
2. Read-only on the large real clone: `bun tests/tools/audit-numbers.ts <clone>` and
   `bun tests/tools/numbers-crosscheck.ts <clone>`.

**Expect (pass):** the CLI under test adds about what rev 2 measured to `sync --check`, `doctor`
and `file-todo plan` (97–123 ms; the default branch's CLI has the numbers now, so the difference
should be near zero); a dry run takes well under a second. On the real clone the audit names only
real clashes, each once, and the cross-check agrees.
**Watch for (fail):** seconds added; a clash said once per sibling; a real duplicate not said.

## Scenario 6 — A todo in work: its lock guards one name, so it is renumbered only where that is safe

**Priority:** critical
**Steps:**
1. A fresh copy `s6`. On `main`: file two todos in one batch (`--new-batch`), commit.
   `novadev worktree create w --todo <batch>/<first>`; in it
   `novadev work start <batch>/<first> --agent <your actor>`.
2. THE HOLDER, a todo `main` also has. In `w`: `novadev renumber todo <batch>/<first>`, with and
   without `--dry-run`. Then on `main`: `novadev todo list`, `novadev status`, and
   `novadev work start <batch>/<first> --agent <another actor>`.
3. SOMEBODY ELSE. `novadev worktree create a`; in `a`: `novadev todo list`,
   `novadev renumber todo <batch>/<first>`, `novadev renumber todo <batch>/<second>`.
4. THE HOLDER'S OWN TODO. In `w`: add a todo to the batch by hand with a number `main` gives to
   another todo afterwards (file one more on `main` and commit — or use
   `make-clash.sh --todo-only` in a second copy and take the lock on beta's todo in `beta`).
   `novadev sync --check` in the worktree; `novadev renumber clashes --dry-run`, then the real run;
   `novadev status` there and on `main`; a waypoint and `novadev work stop` on the new ref.
5. `clashes` PAST A REFUSAL. A copy with `make-clash.sh` (a feature and a todo clash); make a
   second worktree from beta's branch and take the lock on beta's todo THERE; in `beta`
   `novadev renumber clashes`.
6. A LOCK A DEAD WORKTREE LEFT. In a copy: a worktree holds a todo; `rm -rf` the worktree's
   folder. In another worktree `novadev renumber todo` on that todo. Then find, with `novadev help`
   and `novadev work`, how the lock is cleared, clear it, and renumber.

**Expect (pass):** step 2: refused, also on a dry run — "<batch>/<first> is in work here, and it
is also on the default branch main under the same name: … A todo both hold clashes with nothing,
so it needs no new number. If it must change: stop the work (`novadev work stop`), then renumber
it."; nothing moved; on `main` the todo is in work under the worktree's lock and the second
`work start` is not taken. Step 3: the first todo is refused — "… is in work in <the worktree>
(<the holder>): its lock would go on guarding the old number only. It is renumbered where it is in
work, or after that work has stopped."; the second, which nobody holds, is renumbered, and `next`
says it keeps its old number on the default branch until the merge. Step 4: the check fails with
the clash; `clashes` renumbers the holder's own todo, the lock follows (`working.md`, the
registry, `status` in both checkouts), the waypoint and the stop work on the new ref, and the gate
passes. Step 5: the feature is renumbered; the todo is under `left` with "not renumbered — … is in
work in …"; the answer has no "nothing"; no folder of the todo moved. Step 6: refused, naming the
worktree that is gone; after the lock is cleared by a novadev command, the todo is renumbered.
**Watch for (fail):** any order of these in which one todo ends up in work under one name and
"open" under another, or in work twice (`novadev status` in the main checkout says it); a refusal
that does not say who holds the todo or what to do; step 4 refused (then `renumber clashes` cannot
cure the todo a builder is working on); `clashes` stopping half way, with the feature renumbered
and an error; in step 6 no way to clear the dead lock with a novadev command — say what you had to
do. Try other ways around the lock: a batch-wide lock (`novadev work start <batch>`), a paused
lock, `renumber batch`, `--to`.

## Scenario 7 — The heading of held batches says nothing that is not true

**Priority:** normal
**Steps:**
1. In a copy whose `todos/` holds finished batches (this repository has several): on a task
   branch (a worktree) `novadev sync --check` and `novadev sync`; on `main` `novadev sync --check`.
2. Make one of them old: set the date in its `completed.md` back by two weeks, commit. The same
   three commands. Then `novadev sync` on `main`.

**Expect (pass):** the heading is "complete, held in todos/ for N day(s) after it is done, so
recent work stays visible:" with N the project's setting. A batch whose date is ahead says
"archives <date>". The old batch says "held until <date>: the next `novadev sync` on the default
branch archives it" wherever nothing archived it (`--check`, the task branch) — and `novadev sync`
on `main` then archives it and no longer lists it. Nothing says "more day(s)".
**Watch for (fail):** a batch past its date with "archives <a date in the past>"; the old wording;
the line promising an archive on a branch where `novadev sync` will not do it.

## Out of scope

- Another clone, and a branch that exists only on a remote: novadev does not look there when it
  gives a number out. Only the audit after a fetch or a merge covers them.
- Two allocations in the same instant (no lock around "look, then make the folder").
- Renumbering an archived batch or todo: refused by design.
- Files outside `.novadev/`: never rewritten, only listed under `outside`.
- On the default branch itself no branch point helps: old lines that hold the number are rewritten
  there; `read` is the answer to it.
- The rare forms `FEAT-0009_x`, `FEAT-0009a` and `<batch>/1`: in the feature's open questions.
- A todo in work whose folder a branch WITHOUT a checkout also carries is renumbered by its
  holder: nobody can start work on a branch that is not checked out. Say so if you find a way to.
