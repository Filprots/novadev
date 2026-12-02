# ai_completed — renumber-changes-lines-that-mean-something-else

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 641e74d

## Prompt
The tester: with one owner, `novadev renumber` rewrites every bare mention — also lines that never meant the renumbered thing (an example "(FEAT-0026, 0027, 0028 …)" in a page, an old id of a repository that was merged in) — and lists none of them to be read.

## What I did
- **A line older than the thing renumbered is left as it is** (`olderLines` in `src/renumber.ts`, `partedAt` in `src/numbers.ts`). When the feature, the batch or the todo is not there where the branch left the default branch — it was made on this branch — a line that already held the number there cannot mean it. It is not rewritten, and it is answered under `unsure`. This is the tester's case (2), in the flow that matters: renumbering on the branch, before the merge.
- **`read`**: the answer lists the lines of wiki pages, memories and other features' pages that the rewrite changed (40 at most). This is for the tester's case (1), a feature that is old itself: there no program can tell an old id of another repository from a mention, so the lines are given to a reader.
- Not changed: the rare forms the brief names (`FEAT-0009_x` and `FEAT-0009a` are rewritten; `<batch>/1` without the zero is not). They are in the feature's open questions.

## Placement
- `olderLines` and `changedKnowledge`: `src/renumber.ts`, beside `replaceIn`, which now skips the lines it is told to keep.
- `partedAt` (the merge base and what it held): `src/numbers.ts`, which already reads what a commit holds. Not on a hub.

## Verification
- `tests/renumber.test.ts`, new group "a line that is older than the thing renumbered": a page on the default branch that names `FEAT-0001`, a batch and a short ref as examples; the branch then makes all three and renumbers each — the page is byte for byte the same, each line is under `unsure`, and what the branch wrote follows. A second test: a todo that was there before the branch IS meant by its old lines, and they follow.
- The first feature test asserts `read` whole (two lines).
- Full suite in a memory box: 852 pass, 0 fail, 45 files.

## Notes
On the default branch itself there is no "older than the branch": there only `read` helps. That is said in the README and in the feature page.
