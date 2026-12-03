# ai_confirmed — renumber-todo-does-not-see-a-lock-that-is-only-a

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 4; the review of the whole round is in `2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m` (`ai_confirmed.md`). This todo's scenario is 4 — **partial**: the refusal holds everywhere I tried; one of its two ways out does not lead to the renumbering in the plan's own setting, and `renumber batch` does not have the check.

- Rev 3's reproduction (`lock-cases.sh paused-travels`): after `novadev worktree merge` and `novadev worktree remove` the registry is empty and main has the paused `working.md`. `novadev renumber todo` on main and in a new worktree, dry run and real: "… has a lock in this checkout (paused by …) that no worktree of this clone answers for: it came with a merge, or from another clone. … Resume it here (`novadev work start … --take`) or end it (`novadev work stop … --take`), then renumber." Nothing moved, `working.md` included. In rev 3 the todo was renumbered with its lock and both names were resumed.
- END IT works as written: `work stop … --take` releases, the renumbering on main goes through with the line in `next`, and in a worktree the todo is refused as one todo.
- RESUME IT: `work start … --take` on main resumes. The renumbering there is then refused while a worktree carries the todo (the older rule: in work here, and another checkout has it under the same name), and goes through, with the lock file and the registry entry, when no other checkout has it. The plan expected "on main the todo is renumbered".
- A `git clone` of a copy with three committed locks (a todo in work, a todo paused, a batch held whole): `novadev status` there says "in work — 2 todo(s), 1 batch(es)"; `renumber todo` is refused for all three; `work start --take` there, then the renumbering, works and the lock follows.
- The holder, with a lock the registry knows and a todo only its worktree has: renumbered, the lock file and the registry follow, `work stop` on the new ref releases.
- Evidence: `scenario-4-s4-evidence.txt` (parts s4-01 to s4-08).

## Tools built for it
`tests/tools/lock-cases.sh` (todo `2026-12-02_4/01-test-tools-feat-0025-round-4`, commit 08f8606): `paused-travels` asks main and a new worktree, dry run and real; new cases `take-start`, `take-stop`, `clone`.

## Escalated to the human
none

## Off-script findings
- **`renumber batch` does not look at a lock file**: in the clone the batch that a committed batch-root lock holds whole is renamed, with its `working.md`, while `renumber todo` on a todo of it is refused one command earlier. → `2026-12-02_5/04-renumber-batch-takes-no-notice-of-locks`
- **"Resume it here …, then renumber"** promises more than holds on main while any worktree carries the todo. → `2026-12-02_5/06-numbers-small-things-of-round-rev-4`
- A damaged `working.md` with no registry entry refuses too ("a lock that cannot be read"), and `work stop --take` clears it.
- A batch rename on the clone's default branch rewrote one line of another todo's paused `working.md` (its list of the tree at the pause named the batch's folder): the known limit on the default branch.

## Conclusion
`renumber todo` now reads the lock file, and the case of the brief is closed: a paused lock that travelled is not renumbered, on main, in a worktree or in a clone. The same question has to be asked by `renumber batch`.

## Follow-ups
`2026-12-02_5/04-renumber-batch-takes-no-notice-of-locks`, `2026-12-02_5/06-numbers-small-things-of-round-rev-4`
