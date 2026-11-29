# prompt — second-test-round-on-a-task-branch

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-11-29

## A second test round cannot be opened on a task branch, so fixes found by a tester cannot be re-tested before the merge

Filipp, 2026-11-29, in the session of the project <another project>, answered "3 yes" to the lead's question: "Whether to file the second NovaDev todo (\"a second test round can't be opened on a work branch\"). I recommend yes."

## Context from the conversation

Where it was met (novadev 0.18.0, team mode on, three worktrees from `novadev worktree create`): a tester closed round FEAT-0001-<feature 1> on branch <its branch> as passed-with-followups and filed five follow-up todos. The builder fixed them on the same branch, before the merge (todos that build on the same code were waiting). Then:
1. `novadev totest --round FEAT-0001-<feature 1>` on the branch answers "still holds unreviewed results … Its tester closes that round first", although the round is closed (status reviewed). Read in src/totest.ts `newRound`: a task still in totest/ with results refuses; a new revision is revived only from the archive (archive/<year>/totest/<task>/), and the archive is written on the default branch only. So on a task branch there is no supported way to open revision 2.
2. Writing `ai_needstest.md` for the follow-ups on the branch passes `novadev sync --check` there, but (the builder read src/archive.ts `sweepDone` and src/links.ts) at the merge the default branch archives the reviewed round unconditionally, and every todo whose `ai_needstest.md` names the task is then a PROBLEM ("**Test:** <task> does not exist in totest/") until somebody runs `novadev totest --round`. Five gates gave five problems in `sync --after-merge`.
3. Without gates, the follow-up batch counts as complete and archives after three days, together with any revised plan kept in its folder.
What the project did instead: the revised plan kept as a ready file in the batch folder; the tester re-ran the scenarios as an informal pre-merge check outside the round; the lead revives the round after the merge. It works, but the re-test before the merge leaves no test results in totest/, and the gate cannot see that a re-test is owed.

Wanted: a builder can hand fixes back to a tester on the task branch, and the tester can run and record a new round there, before the merge, without breaking `sync --check` on the default branch after it. Directions seen (the choice is the owner's and the builder's): (a) `totest --round` on a task branch revives from the round still in totest/ when its status is reviewed, keeping the reviewed round's results for the archive; (b) the archive of a reviewed round also happens on a task branch inside the round's own task folder history, with the default branch only moving it; (c) an `ai_needstest.md` naming a round that the merge archives is carried over to a revived round automatically. Keep it compatible with rounds, records and locks written by earlier versions.
