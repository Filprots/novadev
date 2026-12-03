---
type: Feature
id: FEAT-0025
title: Unique numbers across worktrees, and novadev renumber
description: "Parallel worktrees stop taking the same feature id, batch name or todo number (a new number looks at every worktree and local branch of the clone), `novadev sync` says when a number is held twice — a problem on a task branch when the default branch holds it — and `novadev renumber feature|batch|todo|clashes` gives it another number and rewrites every reference."
feature-status: shipped
status: stable
area: work
created: 2026-12-01
tags: [numbers, renumber, feature-id, batch-name, todo-number, worktree, parallel, clash, duplicate-id, merge, dry-run]
touches: [src/numbers.ts, src/renumber.ts, tests/numbers.test.ts, tests/renumber.test.ts, tests/tools/renumber-check.ts, tests/tools/make-clash.sh, tests/tools/audit-numbers.ts, tests/tools/numbers-crosscheck.ts, tests/tools/clash-to-merge.sh, tests/tools/lock-cases.sh, tests/tools/archived-batch-cases.sh]
depends-on: [FEAT-0005, FEAT-0002, FEAT-0009]
supersedes: []
superseded-by: []
conflicts-with: []
sources:
  - resource: todo:2026-11-29_1/01-parallel-worktrees-same-numbers
generated: { by: claude-code/claude-opus-5-5-tester, at: 2026-12-03T11:27:23+01:00 }
stale_after: 2027-12-03T11:27:23+01:00
---

# FEAT-0025 — Unique numbers across worktrees, and novadev renumber

## What it does

- **A new number looks at the whole clone.** `novadev features --new`, `novadev new` and
  `novadev file-todo` take one past the highest feature id, same-day batch name or todo number of
  a batch — in this checkout, in the checkout of every other worktree (uncommitted folders count)
  and on every local branch no worktree has checked out. A worktree whose folder was deleted is
  asked through its branch, or through its commit when it was on a detached HEAD. Outside git, or
  with one checkout, nothing changes.
- **`novadev sync` and `novadev doctor` say when a number is held twice:**
  - two todos of one open batch with one number: a NEXT ACTION (`<batch>/01` names both) — said
    where one of them was made, and on the default branch when both are there already;
  - a feature id, a batch name or a todo number of a task branch that the default branch gave to
    something else: a PROBLEM there, so `sync --check` and the worktree gate fail before the merge
    — also after the task branch has merged the default branch. One line per number: the older
    "duplicate id" line of `novadev links` is not said beside it (alone, on the default branch, that
    line now names the command);
  - the same against a sibling worktree or local branch: a NEXT ACTION on both sides (a sibling
    that only carries the default branch's folder is not a second owner: told once);
  - a number that existed where the branch left the default branch is a rename, not a clash —
    as long as this checkout does not hold the other owner too; on the default branch itself
    nothing is said about the others.
- **`novadev renumber feature <FEAT-NNNN-slug>` / `batch <batch>` / `todo <batch>/<NN-slug>`**
  moves the folders (a feature's test task and its archived rounds too) and rewrites every text
  file under `.novadev/`. `--to` names the number (a taken one is refused), `--by <actor>` records
  a feature's renumbering (an "update" on the feature; a page that only mentions the number keeps
  its stamps), `--dry-run` changes nothing. The answer is JSON: `renumbered` with `moved`,
  `rewritten`, `unsure`, `read`, `next`, and for a feature also `outside` and `recorded`.
- `read` names every knowledge page the rewrite changed, for a feature, a batch and a todo: the
  first changed line of each page, then more of each in turn up to 40 lines, and an entry that
  says how many more of its lines changed.
- A line that is older than the thing renumbered is left as it is and answered under `unsure` —
  with one owner of the number in the checkout and with two, for the bare number and for the whole
  folder name. With two owners, the lines from before the branch are listed last and counted.
- **A batch or a todo another place has under the same name is ONE batch, ONE todo.** On a task
  branch it is not renumbered: it would have two names until the merge, and work could start on
  each. With the default branch that is never wanted. With a sibling worktree or a branch it is
  refused too, unless the name or the number really is held twice — then somebody must begin, and
  `next` says who still has the old one. On the default branch a shared todo is renumbered: the
  cure for two todos that were merged with one number.
- **A todo in work is renumbered only where its lock is**, and only while no other checkout shows
  it under the same name. In work in another worktree, or in work here while the default branch or
  a sibling worktree has it too: refused, with who holds it. The lock is first of all a file: a
  `working.md` in this checkout that no worktree of the clone answers for (it came with a merge)
  refuses too. (`renumber batch` asks neither the registry nor the file: see the known limits.)
- Merging the default branch into the task branch does not hide a clash: with both owners in one
  checkout it is still a PROBLEM, so `novadev worktree merge` does not land it. That holds for an
  owner in the ARCHIVE too: a batch in `todos/` that holds a todo the default branch's archived
  batch of that name does not is a PROBLEM before that merge and after. Where the archived todos
  are still in `todos/` here, the line says to merge the default branch in first; `renumber batch`
  then renames what is left, and leaves the archived batch alone (two batches of one name in one
  checkout: only what certainly is the one in `todos/` follows).
- **`novadev renumber clashes`** cures every clash with the default branch in one run. Under
  `left` it says what it did not renumber, with the reason: a clash with a sibling (not decided
  here), and a clash that is not this checkout's to cure now (a todo in work elsewhere, a shared
  batch) — the others are renumbered all the same. Its dry run names every path and quotes every
  line as the real run does.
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
todos its test plan lists or whose gate names its test task — and every other line with the bare
number is answered under `unsure`, untouched. `olderLines` keeps the lines that already held the
number where the branch left the default branch (`partedAt`), when the thing itself is newer.

**What a task branch made** is asked of that same branch point, never of folder names: a feature
or todo folder that was there under the very same name was not made on the branch (if the default
branch renamed, renumbered or archived it since, the merge moves it), and a todo it added to a
batch the default branch archived is one that was not in `todos/` there. `movedOnDefault` names
what the default branch moved since; `renumber todo` and `renumber batch` refuse it on a task
branch. One function, `lockRefusal`, asks the locks for a todo and for every todo of a batch.

`src/knowledge.ts` (`unrecordedChanges`) reads a feature folder that moved to another id as
renumbered, not deleted, and asks for the log entry of it until one is recorded. It does not take
a page for changed when its text before and after is the same once the numbers that were
renumbered since the last commit are set equal (`renumberedSinceCommit` in `src/numbers.ts`).

It cannot see another clone or a branch that is only on a remote; for those the audit is the net.
Two allocations in the same instant can still take one number: there is no lock around "look,
then make the folder".

## Progress

- 2026-12-01 — built: clone-wide numbers, the audit in `sync` and `doctor`, `novadev renumber` (`2026-11-29_1/01-parallel-worktrees-same-numbers`)
- 2026-12-01 — test round rev 1, by a tester: passed with follow-ups. Every scenario passed as written; seven problems were found beyond the plan's steps and filed as batch `2026-12-01_2` (`2026-11-29_1/01-parallel-worktrees-same-numbers` confirmed). The tester's tools are in `tests/tools/` (`2026-12-01_1/01-test-tools-feat-0025`). The feature stays in-progress until `2026-12-01_2/01-clash-not-seen-after-default-branch-merged-in` lands.
- 2026-12-01 — the seven findings of the first test round are fixed: a clash is still seen after the default branch is merged in; `--by` no longer re-stamps pages; attribution with two owners is stricter; older lines are left; a shared batch is not renamed (batch `2026-12-01_2`)
- 2026-12-01 — test round rev 2, by a tester: passed with follow-ups. The seven fixes hold on real trees and in the real flows: in both orders of the steps the gate fails and `novadev worktree merge` and the merge queue land nothing; on a copy of a large real project (622 concepts) a feature renumbered with `--by` re-stamped no other page, and the stale and drifted lists stayed as they were. Five follow-ups beyond the plan, batch `2026-12-01_6` — the first: `renumber todo` takes no notice of who holds the todo (`2026-12-01_3/01-renumber-todo-the-default-branch-also-has` confirmed; the tester's tools: `2026-12-01_5/01-test-tools-feat-0025-round-2`)
- 2026-12-02 — the five findings of the second test round: a todo in work is refused where its lock would guard one name only; older lines are left with two owners too; `read` for a batch and a todo, spent page by page; a detached worktree that is gone, a dry run that quotes as the real run, one line per clash (batch `2026-12-01_6`)
- 2026-12-02 — test round rev 3, by a tester: passed with follow-ups. The five fixes hold as their briefs asked, on real trees and in the real flows (both orders of the clash, `novadev worktree merge`, the merge queue, a copy of a large real project with 627 concepts); the heading of held batches is true on a task branch and on the default branch. Six follow-ups beyond the plan, batch `2026-12-02_3` — the first: a batch name or a todo number held twice LANDS on the default branch through `novadev worktree merge` and the queue when the other owner is in its archive (`2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` and the four beside it confirmed; the tester's tools: `2026-12-02_2/01-test-tools-feat-0025-round-3`)
- 2026-12-02 — three findings of the third test round: a clash with a batch the default branch has archived is a problem before and after the default branch is merged in, and `renumber batch` cures it; a todo another place has is not renumbered on a task branch; a lock that is only a file refuses (`2026-12-02_3/01`, `02`, `03`)
- 2026-12-02 — test round rev 4, by a tester: passed with follow-ups. The three fixes hold as their briefs asked, in the real flows: the two shapes of an archived batch do not land in any order (`novadev worktree merge`, the queue alone, the cure before and after the default branch is merged in), the cure works and main archives the renamed batch on its day; the three cases of a shared todo are refused and the exception has no dead end; a lock that is only a file refuses on main, in a worktree and in a clone. On a large real clone (46 worktrees, 36 still carrying batches its default branch has archived) the new PROBLEM is said for the one worktree that really added a todo to an archived batch, and for no other. Six follow-ups beyond the plan, batch `2026-12-02_5` — the first: a batch name held twice still lands when the folder names of its todos are the same as the archived batch's (`2026-12-02_3/01`, `02`, `03` confirmed; the tester's tools: `2026-12-02_4/01-test-tools-feat-0025-round-4`)
- 2026-12-03 — the six findings of the fourth test round: what a task branch added is asked of where it left the default branch, not of folder names (a batch that only shares folder names with an archived one is a problem; a worktree that added nothing is not); `renumber batch` keeps every byte of an archived batch and asks the locks; another worktree that shows a todo or a batch refuses its renumbering on a task branch (the owner's decision); five small things (`2026-12-02_5/01` to `06`)
- 2026-12-03 — test round rev 5, by a tester: passed with follow-ups. The six fixes hold: two batches that only share folder names never land, in any order or flow, and no renumbering changes the archive; `renumber batch` asks every lock, and no todo was ever in work under two names; another worktree refuses in both, and the parked branch keeps the exception. On a large real clone (50 worktrees, 42 carrying archived batches) the audit makes 2 reports, both true, and none for a stale worktree, also after main follows its own NEXT ACTIONs. Four follow-ups, batch `2026-12-03_2` — the first: the cure of the same-folder shape is refused while a stale worktree carries the archived batch, because `renumber batch` still asks other worktrees by folder name (`2026-12-02_5/01` to `06` confirmed; the tester's tools: `2026-12-03_1/01-test-tools-feat-0025-round-5`)

## Known limits

The first test round (rev 1) found seven defects. All seven are fixed in batch `2026-12-01_2`; what
is left is what a program cannot decide:

- **A feature that is old itself, renumbered where no branch point helps** (on the default branch,
  or a feature that was there before the branch): every bare mention is rewritten, also one that
  meant something else (an old id of a repository that was merged in). Read the lines under `read`.
- **Two owners of a number in one checkout:** only what is certain follows; read `unsure`.
- A page changed by hand and by a renumbering in the same round is still listed by `novadev sync`
  as changed without a record.

The second test round (rev 2) confirmed those fixes and found five more things beyond its plan.
They are fixed in batch `2026-12-01_6` (a todo in work, older lines with two owners, `read`, three
small things, the gate's excerpt); the owner chose the refusal for a todo in work (2026-12-02).
What is left of them:

- On the default branch itself no branch point helps: with two owners there, the whole folder name
  is rewritten in every line (the clash was merged already).
- A todo in work whose folder a branch WITHOUT a checkout also carries is renumbered by its holder.
  (Round rev 3: work CAN start on that branch — once somebody checks it out, the todo reads open
  there under the old name.)

The third test round (rev 3) confirmed those five fixes and found six things beyond its plan
(batch `2026-12-02_3`). The first three are fixed — the clash with an archived batch, a todo that
is renumbered before it is locked (the owner chose the refusal, 2026-12-02), a lock that is only a
file. Open:

- The lock of a deleted worktree is refused with advice nobody can follow; `novadev worktree remove`
  or any `novadev work start` that is taken clears it
  (`2026-12-02_3/04-renumber-refusal-for-the-lock-of-a-dead-worktree`).
- A line is "older than the branch" by its file's path and its whole text: a file that moved on the
  branch is rewritten, and with one owner in the checkout the other owner's whole folder name in a
  new line is rewritten too (`2026-12-02_3/05-older-lines-are-told-by-path-and-by-the-whole-li`).
- Four small things (`2026-12-02_3/06-numbers-small-things-of-round-rev-3`).
- A todo whose number really is held twice, and that a sibling worktree or a branch carries too, is
  renumbered in one of them (somebody must begin): until the two are merged it has two names, and
  `next` says so. The same on the default branch for the worktrees that still carry the old name.

The fourth test round (rev 4) confirmed those three fixes and found six things beyond its plan
(batch `2026-12-02_5`). All six are fixed (commit 2d615c5), with one rule in place of the
folder-name test — what a task branch ADDED is what was not there where it left the default branch.
The owner chose (2026-12-03) that another WORKTREE showing a todo or a batch refuses its
renumbering on a task branch; the exception stays for branches nobody has checked out. What is left:

- **Two live worktrees of the same work with a real clash:** neither can renumber until one of them
  is merged into the other and removed. Not a dead end, but a step a builder must take by hand.
- **The merge base decides what was added.** Where git cannot tell (no merge base), the folder names
  decide, as before.
- A todo or a batch that the default branch moved since the branch left it cannot be renumbered on
  that branch: merge the default branch in, and git moves it.

The fifth test round (rev 5) confirmed the six fixes and found, beyond its plan (batch `2026-12-03_2`):

- **The cure of two batches that only share folder names is refused** while another worktree still
  carries the ARCHIVED batch: `renumber batch` asks whether another worktree shows the batch by
  folder name, and its way on (`git merge <that worktree>`) conflicts. `novadev worktree sync` of
  that worktree is the way out, and is not named (`2026-12-03_2/01`).
- **The merge-base rule is not yet everywhere:** `doctor`'s archive line in a worktree that added
  nothing (`2026-12-03_2/02`), and the features' "duplicate id" line and `renumber feature` after
  main cures a feature (`2026-12-03_2/03`).
- Three small things (`2026-12-03_2/04`).

## Open questions

- Remote-only branches and other clones are not looked at when a number is given out.
- A todo or batch renumber does not tell which lines of a merged batch mean which todo beyond `<batch>/NN`: the folder name is rewritten everywhere, the short ref only when one todo held the number.
- Rare forms: `FEAT-0009_x` and `FEAT-0009a` are rewritten (only a digit after the id stops the match); `<batch>/1` without the zero is not.

---

The work that built it and the human test rounds that checked it: [work.md](work.md) ·
[tests.md](tests.md) — both derived by `novadev sync`.
