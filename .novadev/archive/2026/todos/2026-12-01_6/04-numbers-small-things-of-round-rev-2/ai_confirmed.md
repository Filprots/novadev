# ai_confirmed — numbers-small-things-of-round-rev-2

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed
**Feature:** FEAT-0025, FEAT-0005
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 3. The review of the whole round — every scenario, every finding, the tools — is in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`). This todo's three things are in scenarios 1, 3 and 4.

- **(1) The dry run of `clashes` quotes as the real run — pass.** `renumber-check.ts compare` on eight pairs of a dry run and a real run of `novadev renumber clashes` (scenario 3: five copies, both orders, a batch clash and a todo clash; scenario 6: three): no difference in folders, paths, mentions, nor in the TEXT of any `unsure` or `read` line. The line of rev 2 ("The beta thing (FEAT-0026) …" in the dry run) now reads "The beta thing (FEAT-0027), for the clash fixture. See `2026-12-02_2/01` and `2026-12-02_2/02-beta-work`." in both. The riskiest thing the gate named — a path an earlier renumbering moves and a later one names — is in every one of those runs (the feature moves beta's records, the todo names them): the same in both. (`scenario-3-s3-evidence.txt`)
- **(2) A deleted worktree on a detached HEAD — pass** (scenario 1). FEAT-0031 and batch 2026-12-02_5, held only by the commit of a deleted detached worktree, were not given out again (FEAT-0032, batch _6); a todo number through such a commit neither (02 there, 03 on main); nor the id of a locked, deleted detached worktree. No error for the missing folder, 58–67 ms. (`scenario-1-s1-evidence.txt`)
- **(3) One PROBLEM line per feature clash — pass.** After the default branch is merged into the task branch: "2 problem(s)" for the feature and the todo, in `sync --check` and `doctor`, no "duplicate id" line (scenario 3, order B). Alone, on the default branch, the line names its command and is said once: "duplicate id FEAT-0026 (also FEAT-0026-alpha-thing) — one of the two takes another id: `novadev renumber feature FEAT-0026-beta-thing`", and the command works (scenario 4). (`scenario-4-s4-evidence.txt`)

## Tools built for it
Todo `2026-12-02_2/01-test-tools-feat-0025-round-3`, commit 7d8d856, in `tests/tools/`: `clash-to-merge.sh` (new) makes the dry run, the real run and the `compare` of a clash in either order; `renumber-check.ts compare` is as round rev 2 left it.

## Escalated to the human
none

## Off-script findings
none for these three things.

## Conclusion
All three are as the brief asked, in the real flows.

## Follow-ups
none
