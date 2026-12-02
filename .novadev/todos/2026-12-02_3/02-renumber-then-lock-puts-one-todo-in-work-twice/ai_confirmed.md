# ai_confirmed — renumber-then-lock-puts-one-todo-in-work-twice

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 4; the review of the whole round is in `2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m` (`ai_confirmed.md`). This todo's scenario is 3 — **partial**: every written step passed, and one todo was in work twice again by another way.

- The three cases of the brief, nine runs (`--dry-run`, by folder, by number): (a) a todo the default branch has — "… is also on the default branch main under the same name: it is one todo. …"; (b) a worktree made from the branch has it and (c) a branch without a checkout has it — "… under the same name, and nothing holds its number twice: it needs no new number. …". Exit 1, nothing moved; work started afterwards is taken once; `novadev status` on main never says two. In rev 3 all three were renumbered and started twice.
- The exception (the builder's own decision, which the owner must know): a todo whose number really is held twice is renumbered though the second worktree carries it, and `next` says "… is also in worktree … under its old number, until that is merged with this: … Bring this renumbering there soon." The second worktree merges the first cleanly and has one name; both land on main. The same for a batch name. Without the exception these clashes would have no cure: I looked for a dead end and found none.
- On main two todos that were merged with one number: one is renumbered, `next` names who still has the old number, and a worktree has the new one after `novadev worktree sync`.
- Evidence: `scenario-3-s3-evidence.txt` (parts s3-01 to s3-05), from `tests/tools/lock-cases.sh`, 19 cases.

## Tools built for it
`tests/tools/lock-cases.sh`, brought up to date and extended (todo `2026-12-02_4/01-test-tools-feat-0025-round-4`, commit 08f8606): the three cases of this brief answer "refused" with their reason, and nine cases are new.

## Escalated to the human
none

## Off-script findings
- **The window of the exception, which the plan asks about.** After the renumbering in the first worktree, `novadev work start` on the old name in the second is taken and on the new name in the first is taken: "in work — 2 todo(s)" for one todo. The session on the old name is told nothing. The line in `next` is not enough there: it reaches only the one who renumbers. A refusal of the renumbering would be the dead end; what could close the window is `novadev work start` in the second worktree. → `2026-12-02_5/05-the-exception-leaves-both-names-to-be-started`
- **One todo in work twice through `renumber batch`**: the batch exception renames a batch while the second worktree has a todo of it in work; `renumber todo` refuses in that state, `renumber batch` has no such check. → `2026-12-02_5/04-renumber-batch-takes-no-notice-of-locks`
- **After main renumbered a shared todo**, each worktree that still carries the old number is told, before it syncs, "Renumber yours on this branch"; doing so gives the todo a third number and the merge conflicts. → `2026-12-02_5/03-a-worktree-that-added-nothing-is-called-a-clash`
- With the todo in work in the second worktree BEFORE the renumbering, every renumber command refuses in both worktrees until that work stops; the two refusals contradict each other in their wording. → `2026-12-02_5/06-numbers-small-things-of-round-rev-4`

## Conclusion
The refusal the owner chose is in place and holds for the three cases of the brief. The exception does what it is for — a real clash has a cure while an old branch of the same work exists — at the price of a window in which both names can be started; that price is the owner's to accept or not. `renumber batch` needs the lock checks `renumber todo` has.

## Follow-ups
`2026-12-02_5/03-a-worktree-that-added-nothing-is-called-a-clash`, `2026-12-02_5/04-renumber-batch-takes-no-notice-of-locks`, `2026-12-02_5/05-the-exception-leaves-both-names-to-be-started`, `2026-12-02_5/06-numbers-small-things-of-round-rev-4`
