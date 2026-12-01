# ai_completed — second-test-round-on-a-task-branch

**Date:** 2026-12-01
**Feature:** FEAT-0006, FEAT-0004
**Commits:** 3237ba3

## Prompt
A second test round cannot be opened on a task branch, so fixes found by a tester cannot be re-tested before the merge (Filipp, 2026-11-29, from the <another project> session). `novadev totest --round` answered "still holds unreviewed results" for a round that was reviewed; gates written on the branch for the follow-up todos became five problems on the default branch after the merge, because it archives the reviewed round from under them.

## What I did
The owner chose design A on 2026-12-01: "Archive on the branch".
- `src/archive.ts`: `roundDestination` names a closed round's archive folder (`archive/<year>/totest/<task>/rev<N>-<date>/`) and `archiveRound` moves the round there. `sweepDone` now calls them, so the sweep and `totest --round` cannot name the folder differently.
- `src/totest.ts`, `newRound`: a task that is still in `totest/` and `reviewed` is archived first, on any branch, and the next revision is revived from it through the path that already revived from the archive. The command prints `archived the closed round first: totest/<task> → archive/…`. A round with results nobody reviewed is refused as before, and the old message is now true for the only case that reaches it.
- `src/totest.ts`, `refuseRoundTheDefaultBranchArchives`: on a task branch, when the default branch's tree holds the same round closed too (same revision, `reviewed`, in its `totest/`), the command refuses and says to run `novadev sync` there and merge it in first. Otherwise both branches would move the same folder. `fileAtRef` in `src/git.ts` reads the plan from the default branch; when git cannot tell, nothing is refused.
- `src/totest.ts`: a new round clears `skipped:` and `skipped-by:` of the round it is revived from. They would have marked a round that was really tested as skipped by the owner in the feature's `tests.md`. This also changes the revive from the archive on the default branch.
- `src/totest.ts`, the list `novadev totest` prints: on a task branch a closed round no longer says it waits for `novadev sync` to archive it. It says the default branch archives it after the merge, and that `novadev totest --round <task>` opens the next round here. On the default branch the words are the old ones.
- `src/links.ts`, `auditLinks`: a todo whose `ai_needstest.md` names a round that is `reviewed` and still in `totest/` is a PROBLEM that says what to do (close the gate if it was tested in that round; else `novadev totest --round <task>` and list the todo). So `sync --check` — the worktree gate — fails on the branch, before the merge. The older problem "does not exist in totest/" now adds the way out when the task's rounds are in the archive.
- Docs: `templates/skills/novadev-work.md` (phase 5 "Tested on this branch, before the merge", the gate paragraph, phase 6, and the one exception in phase 10's "Archiving happens on the default branch only"), `templates/skills/novadev-test.md` (step 7), the README (*A second round before the merge*, the archive paragraph, the upgrade note "Also since 2026-12-01"), the CLI help. `novadev deploy` in this worktree refreshed `.novadev/skills/`.
- No version bump: still 0.18.0, no layout change. Rounds, records and locks keep their shape.

## Placement
- Naming and moving one closed round: `roundDestination` and `archiveRound` in `src/archive.ts`, the module that owns every move into `archive/` (231 → 256 lines); the sweep's own lines moved into them.
- The closed round in `--round`, the guard and the list's words for a task branch: `newRound`, `refuseRoundTheDefaultBranchArchives` and `print` in `src/totest.ts`, the command's module (398 → 454 lines).
- The gate on a closed round: `auditLinks` in `src/links.ts`, beside the check "does not exist in totest/" (568 → 583 lines).
- `fileAtRef`: `src/git.ts`, the shared home of read-only git questions (446 → 454 lines).
- None is a hub: the project names none, and `src/lib.ts` is not touched.

## Verification
- `tests/totest-round-on-branch.test.ts` (new, 17 tests; the real CLI on fixture repositories with real branches and merges). The list on a task branch and on the default branch; the closed round on a branch is archived with its results where the sweep would put it, and revision 2 opens from its plan; a bare `FEAT-0001` names the task; the same on the default branch; unreviewed results refused with the whole message; a round of that name already in the archive refused, nothing moved; a round the default branch holds closed too refused, then opened after `sync` there and a merge; a round the owner skipped reopens without `skipped:`; both rounds closed on the branch, merged: the default branch's `sync` and `sync --check` are clean and the archive holds rev 1 and rev 2 with all results; merged while round 2 is open: no problem, the gate and the open round are there; a gate on a closed round fails `sync --check` and `doctor` on the branch, and doing what the message says clears it; the tester's own close never shows the problem; the default branch's message after it archived the round; a gate on a task that never existed keeps the plain message; 2 docs tests. On an untouched copy of this branch's base, 13 of the 17 fail; the 4 that pass there are the controls.
- Neighbours run with it: `tests/branches.test.ts`, `tests/tester-testing.test.ts`, `tests/test-skip.test.ts`, `tests/docs.test.ts`.
- Full suite, in a memory box, on the content that is committed: 827 pass, 0 fail, 44 files, 135 s.
- No tester round: every behaviour here is a CLI answer, a folder on disk or the result of a git merge, and the tests make each of them with the real CLI and real git.

## Decisions
- Design A is the owner's. The rest below I decided.
- The guard for a round the default branch holds closed too. It is rare (a round closed and committed on the default branch with no `sync` after it, then a branch cut), but without it the one exception to "archive on the default branch only" would make the exact conflict that rule prevents.
- The words of the `novadev totest` list on a task branch. Nobody asked for them, but "waiting for `novadev sync` to archive it" is not true there, and the list is where a builder looks before the second round.
- The unreviewed-results refusal keeps its text. Only the reviewed case had the false message, and that case no longer reaches it.
- `--round` does not regenerate derived files after its move, as the revive path never did: the next `novadev sync` writes `tests.md`. The test checks that.
- `sync` on the default branch still archives a reviewed round that a gate names (the brief's case 2, when the gate arrives by a merge). Holding the round back would change the default branch's sweep; the problem's message now names the command instead.
- Not built: direction (c) of the brief, carrying a gate over at the merge. With A the gate is written on a round that is open, so nothing is left to carry.

## Notes
- Shared with `2026-11-29_1/01-parallel-worktrees-same-numbers`, built at the same time in another worktree: the README's *Upgrading* section and CLI help, `src/links.ts`, and the test counts in the wiki's workflows and overview pages. Whichever branch merges second measures the counts again.
- Seen on the way, not changed: `novadev help` still does not name `--todo(s)`, `--feature` or `--scope` of `totest --new` (FEAT-0006's open question).
