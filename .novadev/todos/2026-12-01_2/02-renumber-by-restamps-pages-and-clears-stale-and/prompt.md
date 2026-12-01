# prompt — renumber-by-restamps-pages-and-clears-stale-and

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## `novadev renumber … --by` re-stamps every concept that names the number: stale and drifted pages look freshly checked, and `generated` names the renumberer

With `--by`, `novadev renumber` records an "update" for every wiki page, memory and feature whose text held the number. An update writes `generated` (who wrote the page, when) and a new `stale_after`. So a page that was past its `stale_after`, or drifted (its code source changed after its last check), is no longer listed by `novadev sync`, `novadev doctor`, `novadev status` or `novadev knowledge --drifted` — and nobody re-read it: one number in it was replaced. And every such page now says it was written by whoever renumbered.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 2c6aefe.

Reproduction on a copy of this repository (seen in copy s2b): 1. Set `stale_after: 2026-06-01T00:00:00+02:00` in knowledge/features/FEAT-0015-todo-command/feature.md (it names FEAT-0009) and commit; `novadev sync` lists "… is past its stale_after (2026-06-01) — re-check it …". 2. `novadev renumber feature FEAT-0009 --by <actor>`, `novadev sync`. The page now has `stale_after: 2027-12-01…`; the NEXT ACTION is gone, doctor's note is gone, `novadev status` says "0 stale" (was "1 stale"). 3. The same for drift: add `- resource: repo:src/work.ts` to the sources of FEAT-0014 (stamped 2026-11-12; src/work.ts changed 2026-11-27), commit — sync lists it as drifted; `novadev renumber batch 2026-11-12_1 --by <actor>` — `novadev knowledge --drifted` lists nothing.

At scale, on a copy of a large real project (622 concepts): after one feature run and one batch run with --by, 115 concepts carried the renumberer's `generated` stamp, the log had 117 more entries, and the drifted list went 211 → 207 → 176.

`verified` stamps are kept; that part is right. Without --by nothing is stamped, and sync asks for an "update" of each page — which then has the same effect when it is recorded.

A direction, not a decision: a renumbering is a mechanical change. It could keep `generated` and `stale_after` as they were and not count as a check for drift, and still leave its log entry.

Evidence: the round's test-results, files scenario-2-scenario-2-second-pass-evidence.txt (parts 02-feature-check, 03-drift-before, 03-drift-after) and scenario-2-scenario-2-third-pass-large-real-project-evidence.txt.
