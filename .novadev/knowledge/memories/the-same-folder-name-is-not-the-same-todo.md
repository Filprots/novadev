---
type: Gotcha
title: "A rule that tells \"the same todo\" by its folder name is wrong both ways: two todos that share a name pass, and one todo the default branch renamed is called new"
description: "When you test (or change) a check that compares what a task branch holds with what the default branch holds — a number held twice, an archived batch, \"another place also has it\" — and it decides by folder names: build the fixture in which two different todos have one folder name, and the one in which the default branch renamed, renumbered or removed something a worktree still carries."
tags: [testing, tester, numbers, clash, archive, renumber, folder-name, stale-worktree, false-problem, fixture, make-clash]
created: 2026-12-02
sources:
  - id: found
    resource: todo:2026-12-02_4/01-test-tools-feat-0025-round-4
    title: round rev 4 of FEAT-0025-unique-numbers-and-renumber, scenarios 1 and 3
  - resource: todo:2026-12-02_5/01-batch-name-lands-when-the-todo-folder-names-are
  - resource: todo:2026-12-02_5/03-a-worktree-that-added-nothing-is-called-a-clash
  - id: rev5
    resource: todo:2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived
    title: round rev 5 of FEAT-0025-unique-numbers-and-renumber, scenarios 1 and 2
  - resource: repo:tests/tools/archived-batch-cases.sh
  - resource: repo:tests/tools/lock-cases.sh
  - resource: repo:src/numbers.ts
generated: { by: claude-code/claude-opus-5-5-tester, at: 2026-12-03T11:27:37+01:00 }
stale_after: 2027-06-01T11:27:37+01:00
---
The numbers audit (`numberClashes`, `src/numbers.ts`) and `novadev renumber` decided whether this
checkout and another place hold "the same" todo by comparing folder names. A folder name is not an
identity, and round rev 4 found it wrong in both directions.[^found] Since commit 2d615c5
(2026-12-03, batch `2026-12-02_5`) they ask the merge base instead, as the third bullet below says:
what a task branch made is what was not in `todos/` (or `features/`) there. Folder names decide only
where git cannot tell. The fixtures below stay the test of any such rule.

- **Two todos, one name: nothing is said.** A second batch of the name of an archived one, whose
  only todo has the folder name of an archived todo (two clones that filed one brief), reads as "a
  worktree that still carries the archived batch": no PROBLEM, the gate passes, and
  `novadev worktree merge` lands a batch name that is in `todos/` and in the archive. The fixtures of
  three rounds never showed it, because `tests/tools/make-clash.sh` names its two todos
  `…-alpha-work` and `…-beta-work`.
- **One todo, two names: a clash is said.** After the default branch renumbers a todo
  (`novadev renumber todo`), renames a batch (`novadev renumber batch`), or archives a batch from
  which it took a todo, every worktree that still carries the old folder holds "a folder the default
  branch does not have" — and is told it made a clash. In two of the four shapes the line says
  "Renumber yours"; doing so gives the thing a third name, and the merge conflicts. Merging the
  default branch in is what cures it: git moves the folder.

**Why:** both are invisible in a plan whose steps look at the task branch that made something. The
first needs a fixture nobody builds by default; the second shows only in a worktree that did
NOTHING, between the default branch's change and that worktree's next sync — and a real clone has
dozens of those (one had 36 of 46 worktrees still carrying archived batches, and two batches in the
state before the second case, carried by 46 and by 40 worktrees).

**How to apply:**
- After ANY cure on the default branch, run `novadev sync --check` in a worktree that has not merged
  it yet, and do what its line says in a second one. `tests/tools/lock-cases.sh <folder> main-shared`
  and `tests/tools/archived-batch-cases.sh <folder> stale-renumbered stale-removed renamed-on-main`
  do exactly that, one line each.
- For every rule about "the other place also has it", build both: the same folder name with other
  content (`archived-batch-cases.sh <folder> same-folder`), and the same content under another name.
- What tells the two apart is not the name: a folder that is at the merge base under the very same
  name was not made on this branch; and once the default branch is merged in, a batch that is in
  `todos/` and in the archive of ONE checkout is two batches whatever its todos are called.
- git helps and hinders: it moves a renamed folder with the merge, but a FILE added in a folder the
  other side moved is a conflict ("CONFLICT (file location)"), also for a `working.md`.
- A rule taught to ONE question is not taught to the next. Round rev 5 found the folder name still
  deciding "does another worktree show this batch?" in `renumber batch` (a worktree that only carries
  the ARCHIVED batch refuses the cure), and the merge-base question missing from `doctor`'s archive
  line and from the features' "duplicate id" line.[^rev5] After such a fix, grep every place that
  compares a folder or an id with another checkout's, and run the same-folder and stale cases for
  each kind — todo, batch AND feature (`lock-cases.sh <folder> main-shared-feature`).
