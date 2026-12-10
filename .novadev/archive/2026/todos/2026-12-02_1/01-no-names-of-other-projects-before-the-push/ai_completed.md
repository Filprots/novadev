# ai_completed — no-names-of-other-projects-before-the-push

**Date:** 2026-12-02
**Feature:** none — the repository's own records and history, not a behaviour of novadev
**Commits:** 131f251

## Prompt
The owner, before a push of `master`: remove the names of another project's worktrees and batches from the records and the evidence. Then, on two questions: write the unpushed commits again so the names never reach GitHub, and mask the name of one more project too.

## What I did
- **Found where the names were.** Two worktree names and four batch names of a real clone: the plan and the evidence of round FEAT-0025 rev 1 (scenario 5), the record and the review of todo 2026-11-29_1/01. A project name, three feature names and a branch name of another project: the two briefs of batch 2026-11-29_1 and their records, three commit messages, an example in the README (with its line in `tests/docs.test.ts`) and a branch name in `tests/totest-round-on-branch.test.ts`. All of it in commits that were not pushed.
- **Wrote those commits again**, on a temporary branch in a temporary worktree (`git filter-branch`, an index filter that rewrites only the files named above, a message filter). 27 commits were in range; 22 got a new hash, 5 are byte for byte the same. Each name became a placeholder (`<worktree 1>`, `<batch 1>`, `<another project>`, `FEAT-0001-<feature 1>`, `<its branch>`); the README example is `FEAT-0001-dark-mode`, the fixture branch `task-branch`. A mention of an earlier commit in a commit message follows its new hash.
- **Corrected the hashes in the files**, in one commit: 105 mentions in 50 files.
- A backup of the old commits is kept locally as `refs/backup/before-name-removal` — a ref, not a branch, so `git push --all` cannot publish it.
- The memory `this-repository-is-public-no-names-of-other-projects`, so the next builder, tester or filer writes placeholders from the start.

## Placement
nothing new placed — no file under `src/`, `bin/` or `templates/` changed.

## Verification
- The new history against the old, commit by commit (27 pairs): the same author, author date, committer and committer date; the same number of parents, each the new form of the old one; the same subject. 7 messages differ, each only by a name or a hash.
- The trees of the old and the new tip differ in 11 files, each only by a placeholder.
- A clone of the new branch over `file://` (what a push sends): none of the 22 old commits is in it, no blob in it holds one of the names, no commit message does; `novadev sync --check` exits 0, `novadev doctor` is healthy and `novadev links` is consistent there — so every commit a record cites exists.
- No old hash is left in the tree (`git grep`, word by word).
- Full suite on the new tree, in a memory box: 870 pass, 0 fail, 46 files, 157 s.

## Decisions
- The owner, 2026-12-02: "3YES, AND REMOVE THE records and EVIDENCE YES"; then "A · Rewrite local commits" and "A · Mask it too". The rule "never rewrite history" stands; this is the owner's exception for commits that were never pushed.
- Mine: the feature names and the branch name of that other project are masked with its name — they are the same kind of thing, in the same files and commits. Reported to the owner.
- Mine: the hashes in commit MESSAGES are corrected inside the rewrite (a message cannot be corrected afterwards); the hashes in FILES in one commit after it, as the owner was told.
- Mine: the backup is a ref outside `refs/heads/`, not a branch as first said — a branch can be pushed by accident.
- Turned down: a commit that only edits the files. The names would be public in the history.

## Notes
- Project names that this repository names already were left as they are.
- The evidence of round rev 1 was written by its tester; the names in it were replaced by another hand, here. What it shows is unchanged: the counts, the timings and novadev's own wording.
