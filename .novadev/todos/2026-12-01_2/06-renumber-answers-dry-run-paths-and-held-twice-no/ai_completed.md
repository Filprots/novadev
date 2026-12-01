# ai_completed — renumber-answers-dry-run-paths-and-held-twice-no

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester: `renumber clashes --dry-run` names files of a later clash at their path before the earlier renumbering; and the log note of a renumbered feature always says "was held twice".

## What I did
- `renumberClashes` (`src/renumber.ts`): on a dry run, the paths a later renumbering answers are said as they will be once the earlier ones moved their folders.
- The log note is "Renumbered: <old> is now <new> (`novadev renumber feature`)." — nothing about why, which the command does not know.

## Placement
nothing new placed — a loop in `renumberClashes`, one string.

## Verification
- `tests/renumber.test.ts`, the clashes test: no path of the dry run names the feature's old folder, and the todo's entry in the feature's `work.md` is said under the new folder; the log line is asserted whole.
- Full suite in a memory box: 852 pass, 0 fail, 45 files.
