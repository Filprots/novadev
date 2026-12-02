---
id: FEAT-0025-unique-numbers-and-renumber
created: 2026-12-01
updated: 2026-12-02
status: awaiting-test
verdict: 
revision: 4
last-tested: 2026-12-02
todos: 2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m, 2026-12-02_3/02-renumber-then-lock-puts-one-todo-in-work-twice, 2026-12-02_3/03-renumber-todo-does-not-see-a-lock-that-is-only-a
feature: FEAT-0025
scope: novadev renumber and the clone-wide numbers on real project data and real worktrees
---

# Test plan — FEAT-0025-unique-numbers-and-renumber

<!-- LIVING document: one per feature. When new work changes this feature, REVISE the
     scenarios below (rewrite what moved, delete what no longer applies) and log it under
     "## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

**Why this needs a tester:** round rev 3 found one way for a number held twice to LAND on the
default branch, and two ways for one todo to be in work twice (batch `2026-12-02_3`, todos 01, 02
and 03). They are fixed in commit 6134cf2. The builder's tests show each fix on a small fixture.
They cannot show three things. (1) The archived batch in the real flows — `novadev worktree merge`
and the queue, which merge the default branch in themselves — and on a real clone with dozens of
worktrees that still carry batches the default branch has archived: the new rule must fire for the
one that added a todo, and for none of the others. (2) What the new refusals do to real work: a
refusal that leaves a real clash with no cure is worse than the hole it closes. (3) Locks as files
in real trees: a paused lock that travelled, a clone from another machine.

**Already verified automatically:** `bun test` — 887 tests, 0 fail (46 files). By finding:
(01) `tests/numbers.test.ts`, "a batch the default branch has ARCHIVED: what this branch added to it
is a problem before the default branch is merged in and after, and is cured after" — a real
`git merge main`, both PROBLEM lines whole, `clashes` refusing too early, the cure, a stale
worktree that is no clash; `tests/renumber.test.ts`, "a batch in todos/ whose name the archive also
has" and the doctor line. (02) "a todo another place has under the same name is one todo" (a
todo and a batch; refused, then renumbered once the number and the name are held twice), the
refusal for a todo the default branch has, and "on the default branch a todo other places also
carry is renumbered". (03) "a lock that is only a file". The builder also ran your reproduction of
finding 01 once, in both shapes (`make-clash.sh … --archived`, `clash-to-merge.sh`): the gate
fails before and after the merge of the default branch, nothing lands, and after
`renumber clashes` the merge lands a second batch NAME. Do not redo the fixture tests.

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

**Tools:** all in `tests/tools/` (wiki workflows, *Test*): `copy-project.sh`, `make-clash.sh`
(`--new-batch`, `--todo-only`, `--shared-batch`, `--archived`), `clash-to-merge.sh` (a clash to the
merge, in either order), `lock-cases.sh` (ten lock cases, one line each), `renumber-check.ts`,
`time-commands.ts`, `audit-numbers.ts`, `numbers-crosscheck.ts`. The evidence of rev 3 is in
`.novadev/archive/2026/totest/FEAT-0025-unique-numbers-and-renumber/rev3-2026-12-02/test-results/`;
each brief in `.novadev/todos/2026-12-02_3/` names the file and the part that showed its finding.
TO BRING UP TO DATE, by you: `lock-cases.sh` and `renumber-check.ts` were written for the answers
of rev 3 — several cases are refused now, and `renumber batch` has a second path (two batches of
one name in one checkout: only what is certain follows, the rest is under `unsure`).

## Revisions" — never leave a scenario describing behaviour that no longer exists. -->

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

## Scenario 1 — A batch the default branch has archived: the clash does not land, in any order

**Priority:** critical
**Steps:**
1. Two fresh copies. `tests/tools/make-clash.sh <copy> --todo-only --new-batch --archived` in one
   (a batch NAME: nothing shared) and `--shared-batch --todo-only --archived` in the other (beta
   added a todo to a batch main has archived). In each: `tests/tools/clash-to-merge.sh <copy>`.
2. In two more copies of the same two shapes, the other orders by hand: `renumber clashes` BEFORE
   the default branch is merged in; `git merge main` and `novadev sync --after-merge` by hand, then
   the gate, then `novadev renumber batch <batch>` (not `clashes`); the merge queue alone.
3. After the cure and the merge, on `main`: `novadev sync --check`, `novadev doctor`, and
   `novadev sync` with the archive day reached (set the date in the batch's `completed.md` back).
4. A shape of your own: main archives a batch; the branch adds TWO todos to it, one with a number
   the archived batch has and one with a free number, and records that name the batch, a todo of
   the archived batch and a todo of its own.
5. Read-only, on the large real clone: `bun tests/tools/audit-numbers.ts <clone>` and
   `bun tests/tools/numbers-crosscheck.ts <clone>`.

**Expect (pass):** in every order the check and the gate FAIL before the merge of the default
branch AND on the merged result; `novadev worktree merge` and `queue run` answer "nothing merged"
and main's tip does not move. While the archived todos are still in `todos/` of the worktree, the
PROBLEM line and the refusal of `renumber batch` (under `left` for `clashes`) say to merge the
default branch in first. After that merge `renumber clashes` renames the batch in `todos/`: the
archived batch is byte for byte the same; the worktree's own records and the full refs of its
todos follow; a bare batch name outside both batches is under `unsure`, untouched. Then the gate
passes, the merge lands, main holds the archived batch and the renamed one, and `novadev sync` on
main archives the renamed one on its day without stopping. Step 5: the audit says the clash for
the worktree that added a todo to an archived batch — and for NO worktree that only still carries
batches the default branch has archived; the cross-check agrees.
**Watch for (fail):** any order in which main ends with one batch name in `todos/` and in the
archive; a worktree that added nothing reported as a clash (on the real clone: count them); the
advice "merge first" where the merge then conflicts or the batch still cannot be renamed; a file
of the archived batch changed; a line of the worktree's own todo left with the old batch name
and not listed.

## Scenario 2 — The state already on the default branch: `doctor` names the command, and it works there

**Priority:** normal
**Steps:**
1. A copy with the `--shared-batch --todo-only --archived` shape; merge `beta` into `main` with
   plain `git merge` (no gate), `novadev sync --after-merge`. Leave the worktree in place.
2. On `main`: `novadev sync --check`, `novadev doctor`, then `novadev renumber batch <batch>
   --dry-run` and the real run, `novadev sync`, `novadev doctor`. Then set the batch's date back
   and run `novadev sync`.

**Expect (pass):** `doctor` says "… already exists — this name is taken. Give the batch in todos/
a name of its own: `novadev renumber batch <batch>` (the next free one is …)". The command renames
the batch in `todos/` on main though the worktree still carries it, and `next` says who still has
the old name; the archived batch is untouched; afterwards `doctor` has no such line and `sync`
archives the renamed batch on its day. (`novadev sync --check` on main says nothing about the
state before that: known, and in the record of todo 01.)
**Watch for (fail):** the command refused on main with advice that leads nowhere (rev 3 saw
that); the archived batch renamed or its files changed; `sync` stopping with "archive already
contains …" after the cure.

## Scenario 3 — One todo, one name: a todo another place also has is not renumbered on a task branch

**Priority:** critical
**Steps:**
1. `tests/tools/lock-cases.sh <new folder>` — all ten cases, after you brought the tool up to date.
2. The three cases of the brief by hand (`then-start`, `sibling`, `parked-branch`): a todo nobody
   holds, which (a) the default branch, (b) a worktree made from the branch, (c) a branch without a
   checkout also has. `novadev renumber todo`, with and without `--dry-run`, by folder and by number.
3. THE EXCEPTION. A branch makes a todo; a second worktree is made from that branch; `main` then
   gives the todo's number to another todo. In the first worktree: `novadev sync --check`,
   `novadev renumber clashes`. Then, before the two are merged: try to start work on the old name
   in the second worktree and on the new name in the first. Then bring the renumbering to the
   second worktree (`git merge`), and merge to `main`.
4. The same exception for a batch NAME: a branch makes a batch, a second worktree carries it, and
   `main` makes another batch of that name.
5. On `main`: two todos that were merged with one number, which three worktrees still carry.
   `novadev sync`, `novadev renumber todo` on one of them; then `novadev worktree sync` in the
   worktrees.
6. Look for a dead end: a clash that `novadev sync --check` calls a PROBLEM and that
   `novadev renumber clashes`, `renumber todo` and `renumber batch` all refuse, in a state a
   builder can reach without doing anything by hand in `.novadev/`.

**Expect (pass):** step 2: all three refused, on a dry run too — (a) "… is also on the default
branch main under the same name: it is one todo. …"; (b), (c) "… is also in worktree … / on branch
… under the same name, and nothing holds its number twice: it needs no new number. …"; nothing
moves; `novadev status` on main never says two in work for one todo. Step 3: the check fails with
the clash; `clashes` renumbers the todo though the second worktree carries it, and `next` says
"… is also in worktree … under its old number, until that is merged with this: … Bring this
renumbering there soon." After the merge between the two worktrees there is one name. Step 4: the
batch is renamed, `next` says who still has the old name. Step 5: on main the todo is renumbered,
`next` says who still has the old number, and the worktrees get the new one with their sync.
Step 6: no dead end.
**Watch for (fail):** a refusal in step 3 or 4 (then a real clash has no cure while an old branch
of the same work exists); a state after step 3 in which `novadev worktree merge` lands one todo
under two names; a dead end in step 6 — say the exact state and what each command answered. For
the window in step 3 (two names until the two worktrees are merged) say what you saw when work was
started on both, and whether the line in `next` is enough THERE: the builder chose it over a
refusal because a refusal would be the dead end of step 6.

## Scenario 4 — A lock that is only a file

**Priority:** critical
**Steps:**
1. rev 3's reproduction (`tests/tools/lock-cases.sh <folder> paused-travels`): a paused lock is
   committed, merged with `novadev worktree merge`, its worktree removed. On `main` and in a new
   worktree: `novadev renumber todo` on that todo, with and without `--dry-run`.
2. Then both ways out that the refusal names: `novadev work start … --take` (resume) and
   `novadev work stop … --take` (end), each followed by the renumbering it allows, on `main`.
3. A clone "from another machine": `git clone` of a copy in which a lock is committed (working, and
   paused; a todo's lock, and a batch-root lock). `novadev status`, `novadev renumber todo`.
4. The holder, with a lock the registry knows: a todo only its worktree has is still renumbered,
   and the lock follows (rev 3, scenario 6, step 4 — the code beside it changed).

**Expect (pass):** steps 1 and 3: refused — "… has a lock in this checkout (paused by <holder>)
that no worktree of this clone answers for: it came with a merge, or from another clone. … Resume
it here (`novadev work start … --take`) or end it (`novadev work stop … --take`), then renumber."
— and nothing moves, `working.md` included. Step 2: each command works as the refusal says; after
it the rules of scenario 3 hold (on `main` the todo is renumbered; in a worktree a todo `main` has
is refused as one todo). Step 4: renumbered, lock and registry follow, `work stop` on the new ref.
**Watch for (fail):** the todo renumbered together with its `working.md`; advice in the refusal
that does not work as written; the holder's own renumbering refused; one todo resumed under two
names.

## Scenario 5 — The clashes of the earlier rounds, once more

**Priority:** normal
**Steps:**
1. `tests/tools/make-clash.sh <copy>` (a feature and a batch name) and `--shared-batch` (a todo
   number), each with `tests/tools/clash-to-merge.sh <copy>` and with `--merge-main-first`.

**Expect (pass):** as rev 3 saw: one PROBLEM line per number, the gate and the merge refuse and
print it, the dry run equals the real run, no file under `.novadev/archive/` changes, and after the
cure the merge lands two ids, two batch names or two numbers.
**Watch for (fail):** anything rev 3's evidence (scenario 3) did not show: a new refusal in the
cure, a changed count of problems, a changed archive.

## Scenario 6 — What the audit costs now

**Priority:** normal
**Steps:**
1. `tests/tools/copy-project.sh <this branch> <temp>/s6 --worktrees 40 --branches 20`;
   `tests/tools/time-commands.ts` against the default branch's CLI, three runs; time
   `novadev renumber todo … --dry-run`, `renumber batch … --dry-run` and `renumber clashes --dry-run`
   (each asks for the clashes once more now).

**Expect (pass):** near zero difference to the default branch's CLI for `sync --check`, `doctor`
and `file-todo plan`; a dry run well under a second.
**Watch for (fail):** seconds added; a dry run that grows with the number of worktrees beyond a
second.

## Out of scope

- Another clone, and a branch that exists only on a remote: novadev does not look there when it
  gives a number out. Only the audit after a fetch or a merge covers them.
- Two allocations in the same instant (no lock around "look, then make the folder").
- Files outside `.novadev/`: never rewritten, only listed under `outside`.
- On the default branch itself `novadev sync` says nothing about a batch that is in `todos/` and in
  the archive until that batch is due; `novadev doctor` does. Known; in the record of todo 01.
- The three findings of rev 3 that are still open: the wording for a dead worktree's lock (04),
  "older lines" by path and whole text (05), four small things (06). Do not file them again; say so
  when one of them gets in the way of a scenario.
