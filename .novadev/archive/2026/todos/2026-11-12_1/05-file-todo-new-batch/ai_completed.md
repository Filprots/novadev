# ai_completed — file-todo-new-batch

**Date:** 2026-12-01
**Feature:** FEAT-0009
**Commits:** 6b42886

## Prompt
`novadev file-todo` can start a new batch (`--new-batch`, or a `batch` field in the payload), and the playbook names the limit of 8 parts for each filing. The board's yes on IRR-215 (finding F4 of IRR-176): the nine AI-connector todos landed in batch 2026-11-12_2 of IRRIS _ecosystem, which already held an unrelated todo, and the limit had to be found by trial.

## What I did
- `src/todo-filing.ts`: `planBatch` takes `newBatch` and then answers `nextBatchName` without looking for a batch to reuse; `fileTodos` gets it through `FilingOptions`. `NEW_BATCH` (`'new'`) is the one word the payload's `batch` may say. The refusal over `MAX_PARTS` now says how many parts came, that nothing was filed, and how to file the rest (`tooManyParts`).
- `src/file-todo.ts`: `plan [--new-batch]` and `file <payload.json> [--new-batch]` (the option before or after the payload), and `"batch": "new"` beside `parts`. A `batch` that is not `"new"` is refused. An option the command does not know is refused by name (`readOptions`): until now `file-todo` passed every extra argument over in silence, so a mistyped `--newbatch` would have filed into the batch the caller wanted to keep apart.
- The new batch carries `.filed-from-chat` like every batch the command makes, so the next filing without the option lands in it. That is how more than 8 parts get into one new batch: `--new-batch` in the first call only.
- Docs: `templates/skills/novadev-file-a-todo.md` (when to ask for a new batch; "One filing takes at most 8 parts" and what to do with more), `templates/skills/novadev-work.md` (phase 1), the README (the command list, a paragraph on the batch a filing lands in, the upgrade note "Since 2026-12-01"), the CLI help. `novadev deploy` in this worktree refreshed `.novadev/skills/`.
- No version bump: still 0.18.0, no layout change. A consumer project gets the playbook text with `novadev deploy`.

## Placement
- Which batch a filing lands in: `planBatch` in `src/todo-filing.ts`, where the reuse rule already is (291 → 313 lines).
- The option and the payload's `batch`: `src/file-todo.ts`, the command's thin CLI layer (73 → 102 lines).
- Neither is a hub: the project names none, and `src/lib.ts` is not touched.

## Verification
- `tests/file-todo.test.ts` (new, 11 tests, the real CLI on fixture projects): with a reusable batch present `plan --new-batch` answers `reused: false`, the next batch and writes nothing; `file --new-batch` creates it and a second `file` without the option reuses it (the brief's test); the option before the payload; `"batch": "new"` and `"batch": null`; a `batch` that is not `"new"` refused; an unknown option refused on `plan` and on `file`; the number after the archive's highest batch of the day; nothing to reuse and a hand-written batch (controls); 9 parts refused with both wordings, then filed as 8 + 1 into one new batch. Run on an untouched copy of master, 9 of the 11 fail; the two that pass there are the controls.
- `tests/docs.test.ts`: 3 new tests — the filing playbook, the work playbook, the README, the upgrade note and the CLI help say it, and the usage line names the option. An older docs test caught my first wording of the playbook (its example finder met my new code block first); the wording is changed.
- Full suite, in a memory box: 810 pass, 0 fail, 43 files, 168 s.
- Read-only commands on the real IRRIS _ecosystem project, the linked CLI against this worktree's: `file-todo plan`, `status` and `todo list` are the same byte for byte; `help` differs by the two new lines.
- No tester round: every behaviour here is a CLI answer or a folder on disk, and the tests run the real CLI for each one.

## Decisions
- Both spellings, as the brief offers: the option for a caller at a shell, `"batch": "new"` for a tool that only writes the payload file.
- `"batch"` takes only `"new"`. Filing into a batch named in the payload was not asked for, and it would go around the rule that a hand-written or started batch is never filed into.
- Unknown options are refused. It changes what a caller that passed junk gets; it was chosen because a mistyped `--new-batch` that is ignored is the failure this todo removes.
- `plan` keeps its three keys. What the reused batch already holds is read with `novadev todo list`; the playbook says so. A `holds` key would have changed an exact-keys assertion in `tests/todo-recipient.test.ts` for something nobody asked for.
- Not done, not asked: taking apart a batch that already mixes two pieces of work (IRRIS batch 2026-11-12_2 stays as it is).

## Notes
- `2026-11-29_1/01-parallel-worktrees-same-numbers` (filed on branch `todo-number-overlaps`, not on the default branch yet) is about the same number source: `--new-batch` takes its number from `nextBatchName` like every filing, so two parallel worktrees still get the same batch name until that todo is done.
- Seen on the way, not changed: `novadev sync --check` (and `sync` on a task branch) prints "complete, held in todos/ for 3 more day(s)" above batches whose grace period is over ("archives 2026-11-27" on 2026-12-01). The number is the setting, not the days left (`src/sync.ts`).
- The wiki pages `novadev sync` listed as drifted after commit 1928bb0 (`wipExempt`) were re-checked in this round; the knowledge log has what changed.
