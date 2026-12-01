# ai_completed — renumber-by-restamps-pages-and-clears-stale-and

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester: `renumber … --by` re-stamps every concept that names the number, so a stale or drifted page is no longer listed though nobody re-read it (115 of 622 concepts on a copy of a real project).

## What I did
- `--by` now records ONE entry: an "update" on the renumbered feature itself. A page that only mentions the number is rewritten and keeps its `generated`, `verified` and `stale_after`. A batch or todo renumbering records nothing: no concept of its own changed.
- So that `novadev sync` does not then ask for an entry per page: the knowledge audit reads off the folders what was renumbered since the last commit (`renumberedSinceCommit` in `src/numbers.ts`) and does not take a page for changed when its text before and after are the same once those numbers are set equal (`unrecordedChanges` in `src/knowledge.ts`).
- The token rules (`featureToken`, `batchToken`, `todoRefToken`, `todoShortToken`) moved to `src/numbers.ts`, so the rewrite and the audit read a number the same way.
- README and the feature page say it.

## Placement
- What was renumbered since the last commit: `renumberedSinceCommit`, `src/numbers.ts` (it already reads what a commit holds and what the checkout holds). Not on a hub.
- The excuse: three lines in `unrecordedChanges`, `src/knowledge.ts`, beside the check it relaxes.

## Verification
- `tests/renumber.test.ts`: with `--by`, `recorded` is the feature alone, the log has no entry for the glossary, the stamps of the glossary and of the other feature are byte for byte what they were, and `sync` says nothing "since the last commit"; without `--by`, `sync` asks for the feature's entry and for nothing else.
- Full suite in a memory box: 852 pass, 0 fail, 45 files.

## Notes
A page changed by hand AND by a renumbering in the same round is still listed: the two texts are then not equal.
