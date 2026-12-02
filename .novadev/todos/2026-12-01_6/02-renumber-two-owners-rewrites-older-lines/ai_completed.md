# ai_completed — renumber-two-owners-rewrites-older-lines

**Date:** 2026-12-02
**Feature:** FEAT-0025
**Commits:** 1cafc18

## Prompt
The tester of round rev 2: with both owners of a feature id in one checkout, the feature's whole folder name is rewritten also in lines that are older than the branch (85 lines of archived evidence on a copy of this repository); the other order of the same cure leaves them.

## What I did
- `renumberFeature`, two owners: the whole folder name is replaced everywhere EXCEPT in lines that were there where the branch left the default branch, when this branch made the feature. Those lines stay, and are listed under `unsure`.
- The lines under `unsure` that are older than the branch are listed last, and the note in `next` counts them: "The last N of them were there before this branch made <folder>: they cannot mean it." A reader checks the first ones only.
- `renumberTodo`: the same for the todo's full ref `<batch>/<folder>`, with one owner and with two.

## Placement
nothing new placed — `olderLines` (already there) is asked on the two-owner path too.

## Verification
- `tests/renumber.test.ts`, new test "with both owners of a number in the checkout, a line from before the branch is still left — also one that holds the whole name": a page on the default branch names the folder, the bare id and the todo's full ref before the branch makes them; after the default branch is merged in, the feature and the todo are renumbered — the old line is byte for byte the same, listed last, counted in `next` (asserted whole); the line the branch wrote follows.
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.

## Notes
On the default branch itself there is no branch point: there the whole folder name is still rewritten in every line. Said in the feature page's known limits.
