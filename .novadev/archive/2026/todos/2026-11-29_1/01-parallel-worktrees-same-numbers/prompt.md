# prompt — parallel-worktrees-same-numbers

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-11-29

## Parallel worktrees give the same number to different features and to different same-day todos; nothing warns before the merge and nothing renumbers

Filipp, 2026-11-29, in the session of the project <another project>: "File a todo in novadev to fix the issue with name overlaps". They said it on the lead's finding: "three parallel worktrees each gave their feature the number `FEAT-0001`, and I found no command to renumber."

## Context from the conversation

Where it was met (novadev 0.18.0): three worktrees made with `novadev worktree create` from the same default branch, one builder in each. Each ran `novadev features --new <slug>` and all three got FEAT-0001 (`FEAT-0001-<feature 1>`, `FEAT-0001-<feature 2>`, `FEAT-0001-<feature 3>`), with three test tasks named `FEAT-0001-<slug>`. One builder did not file its follow-up todos at all, because a second batch of the same day would clash in the same way.

Cause, read in the source: `nextFeatureId` (src/lib.ts) takes the highest number among the features of the CURRENT checkout and adds one. `nextBatchName` (src/todo-filing.ts) takes the highest same-day batch of the current checkout (todos and archive) and adds one. A worktree cannot see what its siblings took.

Reproduced on 0.18.0 in a throw-away project: two branches from one commit; in each, one `novadev features --new` and one `novadev file-todo file`; then both merged into the default branch.
1. Features. Git merges both without a conflict (the folders differ by slug). After that `novadev sync` says `knowledge/features/FEAT-0001-beta: duplicate id FEAT-0001 (also FEAT-0001-alpha)` and `novadev sync --check` exits 1. So the clash IS caught, but only when the second branch meets the first, and then somebody renumbers by hand: the folder name, the id in feature.md, the `**Feature:**` line of every record, the test task's folder and its `feature:` line, its results, and every mention in memories and wiki. There is no command for it.
2. Todos. Both branches got batch `2026-11-29_1` and todo number 01. Git merges them into ONE batch folder without a conflict (`01-alpha-work` beside `01-beta-work`). `novadev sync` reports nothing about it. `novadev todo show 2026-11-29_1/01` answers `"2026-11-29_1/01" matches 2 todos`. So the short ref `<batch>/NN`, an `after` list written with it, and `--todo` of `worktree create` become ambiguous, silently.

Directions seen while looking at it; the choice belongs to the owner and the builder:
(a) give numbers out from a place every worktree of a clone sees (the common git dir already holds the merge queue and the merge lock). This does not help between clones.
(b) warn early: `worktree create`, `worktree gate` or `worktree status` compare the worktree's new feature numbers and batch names with the default branch and with the sibling worktrees' branches.
(c) a renumber command, for a feature and for a todo or batch, that rewrites every reference; `worktree sync` or `worktree merge` could offer it when it sees the clash.
(d) `sync` reports two todos with the same number in one batch.

Keep it compatible with registries, worktree entries and locks written by earlier versions.
