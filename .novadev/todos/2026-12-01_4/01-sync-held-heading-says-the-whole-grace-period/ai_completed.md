# ai_completed — sync-held-heading-says-the-whole-grace-period

**Date:** 2026-12-02
**Feature:** FEAT-0004
**Commits:** 1cafc18

## Prompt
`novadev sync` says "held in todos/ for 3 more day(s)" above batches whose waiting time is already over (the owner's yes to this item, 2026-12-01).

## What I did
- The heading is "complete, held in todos/ for N day(s) after it is done, so recent work stays visible:" — the number is the setting, and it no longer reads as what is left.
- Each batch says its own date: "archives <date>" while the date is ahead; "held until <date>: the next `novadev sync` on the default branch archives it" once it has passed and nothing archived the batch here (`--check`, or a branch that is not the default branch).

## Placement
nothing new placed — the block that prints the held batches, `src/sync.ts`.

## Verification
- `tests/sync.test.ts`: the heading and the line whole for a batch finished today; new test for a batch whose date has passed, under `--check`.
- The README and the playbooks did not quote the old heading (searched).
- Full suite in a memory box: 882 pass, 0 fail, 46 files, 156 s.
