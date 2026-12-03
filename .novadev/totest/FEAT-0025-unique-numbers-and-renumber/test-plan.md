---
id: FEAT-0025-unique-numbers-and-renumber
created: 2026-12-01
updated: 2026-12-03
status: reviewed
verdict: passed-with-followups
revision: 5
last-tested: 2026-12-03
todos: 
feature: FEAT-0025
scope: novadev renumber and the clone-wide numbers on real project data and real worktrees
---

# Test plan — FEAT-0025-unique-numbers-and-renumber

<!-- LIVING document: one per feature. When new work changes this feature, REVISE the
     scenarios below (rewrite what moved, delete what no longer applies) and log it under
     "## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

**Why this needs a tester:** round rev 4 found that a batch name held twice still LANDS when the
branch's todos only share their folder names with an archived batch; that worktrees which added
nothing are called a clash after a cure on the default branch; that `renumber batch` changed a file
of an archived batch and took no notice of locks; and the window of the exception (batch
`2026-12-02_5`, six todos). They are fixed in commit 2d615c5, with one rule in place of the
folder-name test: what a task branch added is what was not there where it left the default branch.
The builder's tests show each fix on a small fixture. They cannot show (1) the real flows —
`novadev worktree merge` and the queue, which merge the default branch in themselves — in every
order; (2) every stale worktree of a large real clone after the default branch follows its own
NEXT ACTION; (3) that the new refusals leave no dead end in real work.

**Already verified automatically:** `bun test` — 894 tests, 0 fail (46 files). By finding:
(01) `tests/numbers.test.ts`, "a batch of the same name whose only todo has a FOLDER name the
archived one has too …" — the PROBLEM line before the merge and after a real `git merge main`,
no "merge first" after it, `doctor` with one line, the cure, the archive unchanged; (02)
`tests/renumber.test.ts`, "a todo folder name BOTH batches have …"; (03) `tests/numbers.test.ts`,
"a worktree that added nothing is no clash after the default branch renumbers a todo, renames a
batch, or archives one it changed" (three shapes, the refusal to renumber, the merge); (04)
`tests/renumber.test.ts`, describe "renumber batch — a todo of it in work has one lock, on one
name" (three tests); (05) "a todo another place has under the same name is one todo: refused on a
task branch — in another worktree always, …" and "a clash that is not this checkout's to cure now
is said under \"left\""; (06) "a lock that is only a file …" (both settings), "a file this branch
added to a todo the default branch archived …", the batch line "one name with two batches". Every
one of these fails on 5c2cad5. Read-only, on the large real clone, the builder ran
`tests/tools/audit-numbers.ts` with the code before and after: the same 2 problems and 2 actions in
48 worktrees. Do not redo the fixture tests.

**Setup:** the branch is `numbers-round4`, checked out at
`/home/fil/_work/novadev-wt/numbers-round4`. Run the CLI under test as
`bun /home/fil/_work/novadev-wt/numbers-round4/bin/novadev.ts <command>` from inside the project
you test (never the linked `novadev`: that is the default branch, without these fixes).
**Every scenario runs on a throw-away COPY under a temp folder**, made with
`tests/tools/copy-project.sh <source> <new folder>`. Never run a writing command in a real project
— the main clone of this repository, a real clone of another project, their worktrees. Real
projects are read from only. Run every `bun test` in the memory box:
`systemd-run --user --scope -q -p MemoryMax=6G -p MemorySwapMax=0 timeout -s KILL 1500 <cmd>`.
This repository is public: write no name of another project's worktrees, branches, batches, todos
or features into a result (memory `this-repository-is-public-no-names-of-other-projects`).

**Tools:** all in `tests/tools/` (wiki workflows, *Test*): `archived-batch-cases.sh` (nine cases of
an archived batch), `lock-cases.sh` (nineteen lock cases), `clash-to-merge.sh`, `make-clash.sh`,
`renumber-check.ts` (check 11: a file of an archived batch changed), `copy-project.sh`,
`time-commands.ts`, `audit-numbers.ts`, `numbers-crosscheck.ts`. The evidence of rev 4 is in
`.novadev/archive/2026/totest/FEAT-0025-unique-numbers-and-renumber/rev4-2026-12-02/test-results/`;
each brief in `.novadev/todos/2026-12-02_5/` names its case and the part of the evidence.
TO BRING UP TO DATE, by you: several cases of `lock-cases.sh` and `archived-batch-cases.sh` print
what rev 4 answered. The answers that changed on purpose: the refusal when another worktree shows a
todo or a batch (the exception is gone there), the refusal of a todo or batch the default branch
moved ("… was there under this name where this branch left the default branch …"), the refusal for
a lock elsewhere ("Renumber it once that work has stopped"), the lock-file refusal with another
worktree ("End it … then renumber: resumed here, it would still be refused …"), the batch line
("one name with two batches").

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
- 2026-12-02 (rev 3) — tested and reviewed by claude-code/claude-fable-5-2-tester: passed-with-followups. Scenarios 1, 2, 4, 5 and 7 passed; 3 and 6 are partial — every written step passed and the five fixes hold as their briefs asked, but a fail condition was reached by a variation: a batch name or a todo number whose other owner is ARCHIVED on the default branch gets through `novadev worktree merge` and the queue (scenario 3), and one todo is in work twice when the renumbering comes before the lock, or when the lock is only a file (scenario 6). Six follow-ups, batch 2026-12-02_3. For the next round: `novadev worktree merge` merges main INTO the worktree first, so "gate, merge, queue, then cure" runs the cure with main merged in in both orders — cure before any merge attempt for the first order (`tests/tools/clash-to-merge.sh --no-merge-attempt`); on a tree with no open batch of today `make-clash.sh` makes a batch-NAME clash — `--shared-batch` gives the todo number, `--archived` the archived owner; scenario 6, step 4: main's todo with the same number is made by hand (`file-todo` there gives a new batch while the batch is in work elsewhere); `tests/tools/lock-cases.sh` runs the ten lock cases in 8 s; a stale copy of rev 2's header that stood between this plan's header and this section (an editing slip) was removed at this close.
- 2026-12-02 (rev 4) — findings 01, 02 and 03 of rev 3 are fixed (commit 6134cf2). The scenarios
  of rev 3 that passed and whose code did not change are DELETED: 1 (new numbers), 2 (`read`) and
  7 (the heading) — their fixture tests are named in the plan of rev 3. New scenario 1 (the
  archived batch, to the merge) and 2 (the state already on the default branch) replace the old 3
  and 4. Scenario 3 is the old 6, rewritten: a shared todo is refused on a task branch, with its
  exception. Scenario 4 (a lock that is only a file) is new. Scenario 5 runs the clashes of the
  earlier rounds once more, because their code path changed. Scenario 6 is the old 5.
- 2026-12-02 (rev 4) — tested and reviewed by claude-code/claude-fable-5-2-tester: passed-with-followups. Scenarios 5 and 6 passed; 1, 2, 3 and 4 are partial — every written step passed but one (scenario 4, step 2: after `work start --take` on main the renumbering is refused again while a worktree carries the todo), and the three fixes hold as their briefs asked. Fail conditions were reached by variations: a batch name held twice still LANDS when the branch's batch holds only todos whose folder names the archived batch has too (scenario 1); a worktree that added nothing is called a clash after main renumbered a todo or renamed a batch, and is told to renumber once more (scenarios 1 and 3); `renumber batch` rewrites the archived todo's own record when a folder name is in both batches (scenario 2); `renumber batch` takes no notice of a lock, so one todo is in work twice (scenarios 2, 3, 4). Six follow-ups, batch 2026-12-02_5. For the next round: `tests/tools/archived-batch-cases.sh` runs nine cases of an archived batch in 30 s and `tests/tools/lock-cases.sh` nineteen cases in 26 s — start there; after ANY cure on the default branch look at what a worktree says BEFORE it syncs (the steps of this plan looked only afterwards); scenario 4, step 2 needs both settings, with and without another checkout that carries the todo; a fixture whose two todos have the same folder name is the shape the rules cannot tell from "the same todo"; on the real clone step 5 found one true report and no false one (46 worktrees, 36 still carry archived batches); a stale copy of rev 3's header that stood between this plan's header and this section (the same editing slip as in rev 3) was removed at this close.
- 2026-12-03 (rev 5) — the six findings of rev 4 are fixed (commit 2d615c5). One rule replaces the
  folder-name test: what a task branch ADDED is what was not in `todos/` (or `features/`) where the
  branch left the default branch. Scenarios 1–6 of rev 4 are DELETED or rewritten: new scenario 1
  (two batches that only share folder names, to the merge), 2 (worktrees that added nothing, after
  each cure on main), 3 (`renumber batch` and locks), 4 (the owner's decision: another worktree
  refuses), 5 (the small things), 6 (the earlier clashes and the cost, once more).
- 2026-12-03 (rev 5) — tested and reviewed by claude-code/claude-opus-5-5-tester: passed-with-followups. Scenarios 3, 4, 5 and 6 passed; 1 and 2 are partial. Scenario 1: the same-folder shape never lands, in any order or flow, and the archive never changes, but its cure is refused while a stale worktree still carries the archived batch (`renumberBatch` asks by folder name), and the refusal's way on conflicts. Scenario 2: no stale worktree is called a clash by the audit (on the large real clone: 2 reports, both true), but `doctor` keeps its archive line in one shape, and a feature cured on main fails every stale worktree's gate. Four follow-ups, batch 2026-12-03_2; the tools' record 2026-12-03_1/01. The result of scenario 3 is headed "Scenario 3 — and locks" (a shell slip of the tester's; the text is whole).


## Scenario 1 — Two batches that only share folder names: the clash does not land, in any order

**Priority:** critical
**Steps:**
1. `tests/tools/archived-batch-cases.sh <new folder> same-folder same-folder-cure` — the two cases
   of findings 01 and 02.
2. In fresh copies, the same shape (main archives a batch; a branch that never had it holds a batch
   of the same name whose only todo has a folder name the archived one has) through the real flows:
   `tests/tools/clash-to-merge.sh` in both orders; `novadev worktree merge` alone; the merge queue
   alone; `git merge main` by hand, then the gate. Then the cure (`novadev renumber clashes`, and in
   one copy `novadev renumber batch <batch>`), the merge, and on `main` `novadev sync --check`,
   `novadev doctor`, and `novadev sync` with the archive day reached.
3. A shape of your own: the branch's batch holds two todos — one with a folder name the archived
   batch has, one with a new folder name — and records that name the batch, the shared full ref
   and the new one. Cure it after the merge and run `tests/tools/renumber-check.ts`.

**Expect (pass):** the check and the gate FAIL before the merge of the default branch AND on the
merged result; the line is "… there is another batch of this name on the default branch …, in its
archive (…) — the merge would leave one name with two batches. Renumber yours …", and never "merge
the default branch in first" for this shape. `worktree merge` and `queue run` answer "nothing
merged". `novadev doctor` says the clash in ONE line. The cure renames the branch's batch; not one
file of the archived batch changes; a full ref to the shared folder name outside both batches is
left and listed under `unsure`. After the cure the merge lands and `main` archives the renamed batch
on its day without stopping.
**Watch for (fail):** any order in which `main` ends with one batch name in `todos/` and in the
archive; a changed file under `.novadev/archive/`; a line of the branch's own todo left with the
old name and not listed; "merge first" said after the merge.

## Scenario 2 — Worktrees that added nothing, after each cure on the default branch

**Priority:** critical
**Steps:**
1. `tests/tools/lock-cases.sh <new folder> main-shared` and `tests/tools/archived-batch-cases.sh
   <new folder> stale-renumbered stale-removed renamed-on-main` — the four shapes of finding 03.
2. In each shape look at the stale worktree BEFORE it syncs: `novadev sync --check`, `novadev
   doctor`, `novadev renumber clashes --dry-run`, then `novadev renumber todo` / `renumber batch`
   on the thing main changed. Then `novadev worktree sync` (or `git merge main` and `novadev sync
   --after-merge`) and `novadev sync --check` again.
3. The same with a stale worktree that ALSO added a todo of its own to that batch (a real clash
   beside a stale carry): the real clash must still be said.
4. Read-only, on the large real clone: `bun tests/tools/audit-numbers.ts <clone>` and
   `bun tests/tools/numbers-crosscheck.ts <clone>`. Count the worktrees that carry a batch or a
   todo the default branch has archived or renumbered, and the reports among them.

**Expect (pass):** step 2: no PROBLEM and no "share the number" action for what main changed;
`clashes` says nothing; the renumber commands refuse with "… was there under this name where this
branch left the default branch, and … it has been … since: … Merge the default branch in …: git
moves it here too." (a batch: "… renamed or removed since" or "archived since"); after the merge of
main there is one name and the check is clean. Step 3: the worktree's own todo is still a PROBLEM.
Step 4: reports only for worktrees that really added something; the cross-check agrees.
**Watch for (fail):** a PROBLEM in a worktree that added nothing; a real clash hidden by the new
rule (step 3); a refusal whose advice then conflicts or leaves a problem.

## Scenario 3 — `renumber batch` and locks

**Priority:** critical
**Steps:**
1. `tests/tools/lock-cases.sh <new folder> exception-batch-held clone` (finding 04, shapes 2 and 3).
2. Shape 1 by hand, as in the brief of `2026-12-02_5/04`: on `main` a batch whose name the archive
   also has, an open todo of it in work in a worktree; `novadev renumber batch <batch>` with and
   without `--dry-run`, and `novadev renumber clashes` where it applies.
3. A batch-root lock (`novadev work start <batch>`) committed, the registry gone (a clone); then
   `work stop --take` and the renaming.

**Expect (pass):** every case refused while a todo of the batch, or the batch, is in work elsewhere
or has a lock no worktree answers for — with who holds it and the way on; nothing moves,
`working.md` included; `novadev status` never says two in work for one todo. After the way on that
the refusal names, the batch is renamed and the lock (if it is this worktree's) follows.
**Watch for (fail):** a batch renamed while a todo of it is in work anywhere in the clone; advice
that does not work as written.

## Scenario 4 — The owner's decision: another worktree that shows a todo or a batch refuses

**Priority:** critical
**Steps:**
1. `tests/tools/lock-cases.sh <new folder> exception-window exception-held` (finding 05).
2. The exception that stays: a branch makes a todo and a batch; a branch nobody has checked out
   carries them too (`git branch parked …`); `main` gives the number and the name to something
   else. `novadev renumber clashes` in the worktree.
3. The way on that the refusal names, followed literally: bring what the other worktree holds into
   this branch (`git merge <branch>`), remove that worktree (`novadev worktree remove <name>`, or
   `git worktree remove <path>`), renumber here, merge to `main`.
4. Look for a dead end: a clash that `novadev sync --check` calls a PROBLEM and that every renumber
   command refuses, in a state a builder can reach without editing `.novadev/` by hand.

**Expect (pass):** step 1: the renumbering is refused in BOTH worktrees with the same way on, and
the holder named where a todo is in work; work cannot be started under two names. Step 2: renumbered,
`next` names the branch(es) that still have the old name. Step 3: each step works as written, and
the merge lands one name. Step 4: none — say each state you tried and what each command answered.
**Watch for (fail):** one todo in work twice; two refusals that contradict each other; a dead end.

## Scenario 5 — The small things of rev 4

**Priority:** normal
**Steps:**
1. `tests/tools/lock-cases.sh <new folder> take-start` in both settings: with another worktree that
   shows the todo, and without one.
2. `tests/tools/archived-batch-cases.sh <new folder> file-in-shared`: read the PROBLEM line, then
   follow it — merge `main` in, move the file as it says, commit the merge, cure, merge to `main`.
3. `tests/tools/make-clash.sh <copy> --todo-only --new-batch --archived`, then
   `tests/tools/clash-to-merge.sh <copy> --merge-main-first --no-cure`: count the `doctor` lines for
   the one clash.

**Expect (pass):** step 1: with another worktree the refusal offers only the end (`work stop …
--take`) and says why; without one, both ways; each way works as written. Step 2: the line names the
file, says git will stop on it ("CONFLICT (file location)") and what to do; done that way, the
merge and the cure work. Step 3: one line.
**Watch for (fail):** advice that does not lead on; a line that names a file the branch did not add.

## Scenario 6 — The clashes of the earlier rounds, and the cost, once more

**Priority:** normal
**Steps:**
1. `tests/tools/make-clash.sh <copy>` (a feature and a batch name) and `--shared-batch` (a todo
   number), each with `tests/tools/clash-to-merge.sh <copy>` and with `--merge-main-first`.
2. `tests/tools/copy-project.sh <this branch> <temp>/s6 --worktrees 40 --branches 20`;
   `tests/tools/time-commands.ts` against the default branch's CLI; time `renumber todo … --dry-run`,
   `renumber batch … --dry-run` and `renumber clashes --dry-run`.

**Expect (pass):** step 1 as rev 4 saw: one PROBLEM line per number, the gate and the merge refuse,
the dry run equals the real run, no file under `.novadev/archive/` changes, and after the cure the
merge lands two ids, two batch names or two numbers. Step 2: near zero difference for `sync
--check`, `doctor` and `file-todo plan` (the merge base is asked once more per checkout); a dry run
well under a second.
**Watch for (fail):** a clash of the earlier rounds no longer seen — the new rule skips a folder
that was at the merge base, so a clash made on the branch must still be one; seconds added.

## Out of scope

- Another clone, and a branch that exists only on a remote: novadev does not look there when it
  gives a number out. Only the audit after a fetch or a merge covers them.
- Two allocations in the same instant (no lock around "look, then make the folder").
- Files outside `.novadev/`: never rewritten, only listed under `outside`.
- On the default branch itself `novadev sync` says nothing about a batch that is in `todos/` and in
  the archive until that batch is due; `novadev doctor` does. Known.
- The three findings of rev 3 that are still open (`2026-12-02_3/04`, `05`, `06`). Do not file them
  again; say so when one of them gets in the way of a scenario.
