# prompt — test-tools-feat-0025

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## Test tools for the round FEAT-0025-unique-numbers-and-renumber

The test plan of round FEAT-0025-unique-numbers-and-renumber names tools that are MISSING, for the tester to build: a script that makes the throw-away copy of a real project and its worktrees; a checker that proves a renumbering is complete (no mention of the old number is left under `.novadev/` outside what `unsure` listed; `novadev sync`, `novadev doctor` and `novadev links` are clean; each feature's derived `work.md` lists the same todos and commits before and after, under the new id); a timer for scenario 5.

## Context from the conversation

Filed by the tester of the round (playbook /novadev-test, step 3: building tools changes the repository, so it is work). The tools go beside the tests, in `tests/tools/`, small, each runnable with one command, and are documented in the wiki's workflows page (Test). No change under `src/` or `bin/`.
