# ai_confirmed — renumber-two-owners-rewrites-older-lines

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 3. The review of the whole round — every scenario, every finding, the tools — is in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`). This todo is scenario 3, step 4, and scenario 4.

- **Scenario 3 — partial** for the round (a clash with an archived owner lands: not this todo's subject); **this todo's part passed**. On copies of this repository, whose archive names the fixture's folder `FEAT-0026-beta-thing` in 157 lines: the cure with `novadev renumber clashes --by …` changed NO file under `.novadev/archive/` and no brief of batch `2026-12-01_2` — with the default branch not merged in (copies s3p, s3c: 586 lines under `unsure`, all older, `next`: "A line that is older than the thing renumbered was left as it is: it cannot mean it.") and with it merged in, by hand or by `novadev worktree merge` (copies s3, s3b, s3d: 519 lines, `next`: "The last 518 of them were there before this branch made FEAT-0026-beta-thing: they cannot mean it."). Rev 2 saw 85 lines in 7 files rewritten in the second order. The same for a todo's full ref. `renumber-check.ts check` with a baseline: every check passed in all five copies; `compare`: the dry run names what the real run did. (`scenario-3-s3-evidence.txt`, parts s3-A to s3-D)
- **Scenario 4 — pass.** On the default branch itself, where no branch point helps, the whole folder name is rewritten in old lines too (12 files of the archive, four briefs, one memory): the known limit, said in the plan and in the feature page; the one changed knowledge line is under `read`. (`scenario-4-s4-evidence.txt`)

## Tools built for it
Todo `2026-12-02_2/01-test-tools-feat-0025-round-3`, commit 7d8d856, in `tests/tools/`: `clash-to-merge.sh` (new) runs a clash to the merge in either order and prints the archive's diff after the cure; `make-clash.sh --shared-batch` for the todo-number clash; `renumber-check.ts` as brought up to date.

## Escalated to the human
none

## Off-script findings
- The riskiest thing this todo's gate named, tried: a line that was EDITED on the branch (a word appended) is no longer old and is rewritten. And two corners beside it: an archived evidence file that MOVED on the branch (`git mv`, as archiving a round on a task branch moves its results) had all 14 mentions rewritten — it is under `rewritten`, not `unsure`; and a NEW line that names the other owner's whole folder ("FEAT-0026 is FEAT-0026-alpha-thing on main", the sentence of novadev's own PROBLEM line) becomes "FEAT-0027 is FEAT-0027-alpha-thing on main" when the default branch is not merged in, and "FEAT-0027 is FEAT-0026-alpha-thing on main" when it is. → `2026-12-02_3/05-older-lines-are-told-by-path-and-by-the-whole-li`

## Conclusion
The rule "a line older than the branch is left" now holds in both orders of the cure, for the bare number, the whole folder name and a todo's full ref, on the one tree where it can show. What is left is how an old line is recognised — by the same path and the same whole text at the branch point — and one difference between the two orders for a new line.

## Follow-ups
`2026-12-02_3/05-older-lines-are-told-by-path-and-by-the-whole-li`
