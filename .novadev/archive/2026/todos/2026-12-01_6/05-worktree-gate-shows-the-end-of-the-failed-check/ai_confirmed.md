# ai_confirmed — worktree-gate-shows-the-end-of-the-failed-check

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0019
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 3. The review of the whole round — every scenario, every finding, the tools — is in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`). This todo is scenario 3, steps 2 and 3.

- **Scenario 3 — partial** for the round (a clash with an archived owner lands: not this todo's subject); **this todo's part passed.** In every gate that failed — `novadev worktree gate beta` in the worktree, `novadev worktree merge beta --yes` and `novadev worktree queue run` from main, in both orders and for both kinds of clash — the output has, under "project: `novadev sync --check` failed:", first the PROBLEM lines, whole, each with its command ("✗ knowledge/features/FEAT-0026-beta-thing: FEAT-0026 is FEAT-0026-alpha-thing on the default branch main — … `novadev renumber feature FEAT-0026-beta-thing` (`novadev renumber clashes` does every one)", "✗ todos/2026-12-02_2/02-beta-work: …"), then the last lines of the check ("WAITING ON A TESTER …", "sync --check: ✗ 2 problem(s)"). `novadev worktree queue list` keeps the first of them in its reason: "the checks failed on the merged result: project: `novadev sync --check` failed: ✗ knowledge/features/FEAT-0026-beta-thing: FEAT-0026 is FEAT-0026-alpha-thing on the default branch main — …". Rev 2 saw the count and the waiting list alone. (`scenario-3-s3-evidence.txt`, parts s3-A, s3-B, s3-D, s3-Q)

## Tools built for it
Todo `2026-12-02_2/01-test-tools-feat-0025-round-3`, commit 7d8d856, in `tests/tools/`: `clash-to-merge.sh` (new) prints the gate, the merge and the queue whole.

## Escalated to the human
none

## Off-script findings
- The riskiest thing this todo's gate named, tried: a gate command of the project's own that prints lines starting with "✗" for another reason. With 14 "✗ lint: warning" lines, the real cause in a plain line and 6 more lines after it, the gate shows ten warnings, "… and 4 more" and the last five lines — not the cause. Before this todo it showed the last five lines alone: no worse, but longer. → `2026-12-02_3/06-numbers-small-things-of-round-rev-3` (its third point)

## Conclusion
A builder whose gate, merge or queued merge fails on `novadev sync --check` now reads why, and the command that cures it, without running the check again.

## Follow-ups
`2026-12-02_3/06-numbers-small-things-of-round-rev-3`
