---
type: Feature
id: FEAT-0017
title: "Merge rules for parallel branches, and sync --after-merge"
description: "Branches that both record knowledge or regenerate derived files merge without conflicts: deploy writes a .gitattributes block (every concept through the novadev-concept driver, which settles the stamps both sides changed; the log by union; derived files keep ours) and the merge drivers, and `novadev sync --after-merge` repairs the log, regenerates and commits."
feature-status: shipped
status: stable
area: close-out
created: 2026-11-10
tags: [merge, gitattributes, merge-driver, novadev-derived, novadev-concept, stamps, generated, stale_after, verified, merge-concept, union, after-merge, parallel-branches, worktrees, log-repair]
touches: [src/merge-rules.ts, src/concept-merge.ts, tests/merge-rules.test.ts, tests/concept-merge.test.ts]
depends-on: [FEAT-0001, FEAT-0008, FEAT-0013]
supersedes: []
superseded-by: []
conflicts-with: []
sources:
  - resource: todo:2026-11-10_1/03-merge-rules-for-parallel-branches
generated: { by: hq/claude-opus-5-5, at: 2026-12-10T18:24:53+01:00 }
stale_after: 2027-12-10T18:24:53+01:00
---

# FEAT-0017 — Merge rules for parallel branches, and sync --after-merge

## What it does

- `novadev deploy` writes a managed block into the project's `.gitattributes`:
  `knowledge/log.md merge=union`, and `merge=novadev-derived` for every derived file
  (`index.md`s, features' `work.md`/`tests.md`, batches' `completed.md`,
  `metrics/latest.json`). It also defines the driver in the clone's git config
  (`merge.novadev-derived.driver true`: keep this side's copy), which every worktree shares.
- Every concept of the bundle merges with the `novadev-concept` driver (the block's first line;
  a later line wins in `.gitattributes`, so the log and the derived files keep their rules). It
  settles only the stamps both sides changed, in the form `novadev knowledge log` writes them:
  `generated` — the later `at`; `verified` — every actor's newest event from both sides;
  `stale_after` — the later date, removed only when the side that removed it deprecated the
  concept. Everything else goes through `git merge-file`, so a real conflict still stops with
  markers. Two branches that both recorded a change to one page in different parts of it merge
  cleanly.[^stamps] Its git command asks `novadev merge-concept --check` first and falls back to
  `git merge-file` when `novadev` is not on the PATH or is older (an older one would read the
  call as a knowledge search and exit 0: "clean", this side's file), so a conflict is never
  settled as "ours" in silence.
- Deploy writes the block into the clone's `<common git dir>/info/attributes` too: git reads
  merge attributes from the checkout being merged INTO, so a branch made before a rule came
  would merge without it until it had merged once; every worktree reads that file, whatever its
  branch. It ranks above `.gitattributes`, so the whole block goes there, in its order.
- `novadev sync` lists a NEXT ACTION when the block is there but this clone lacks a driver (a
  fresh clone), or defines an older command, or lacks the block in its info/attributes, or when
  the block is an older novadev's: `novadev deploy` sets them.
- `novadev sync --after-merge` refuses mid-merge or with uncommitted `.novadev/` changes, joins
  the log's split days (newest first, each entry once), runs sync, and commits what changed
  in `.novadev/` (only those paths, with `git commit --only`).

## How it works

`src/merge-rules.ts`: `MERGE_RULES` / `withMergeRules` / `writeMergeRules` (the block),
`mergeRulesOutdated`, `configureMergeDrivers` / `missingMergeDrivers` (both drivers,
`CONCEPT_DRIVER_COMMAND`), `writeCloneRules` / `cloneRulesCurrent` (the clone's
info/attributes), `repairLog` (on `parseLog`'s "second section"
and "order" problems only), `afterMergeRefusal`, `commitAfterMerge`. `src/deploy.ts` step 6
writes the rules; `src/sync.ts` handles `--after-merge` and the missing-driver action.
`src/concept-merge.ts`: `resolveStamps` (what both sides changed), `mergeConcept` (the stamps
both sides changed replaced by one placeholder line in all three versions, `git merge-file`, then
the settled values put back), `conceptMergeCommand` — `novadev merge-concept` (bin/novadev.ts; `--check` is
the probe), which needs no project around it, because git runs it on temporary files. Without
the driver, git falls back to a text merge and a derived file conflicts (verified by hand,
2026-11-10).

## Progress

- 2026-11-10 — built: `2026-11-10_1/03-merge-rules-for-parallel-branches`
- 2026-11-10 — fixes from the independent review of batch 2026-11-10_1, before the 0.16.0 release (`2026-11-10_1/07-worktree-command`)
- 2026-12-10 — the `novadev-concept` driver: the stamps both sides changed no longer stop a merge (IRRISketch todo 2026-12-09_3/01, the HQ session; still 0.18.0)

---

The work that built it and the human test rounds that checked it: [work.md](work.md) ·
[tests.md](tests.md) — both derived by `novadev sync`.
