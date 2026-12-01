# prompt — test-tools-feat-0025-round-2

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## Test tools for round rev 2 of FEAT-0025-unique-numbers-and-renumber

The test plan of round rev 2 says about the tools: "MISSING, for you to judge: `renumber-check.ts` was written for the answer of rev 1 — it may not know the key `read`, nor that a line under `unsure` is now also a line that was LEFT because it is older than the thing renumbered. Extend it where it reports such a line as a defect."

## Context from the conversation

Filed by the tester of the round (playbook /novadev-test, step 3: building tools changes the repository, so it is work). What the round needs from the checker beyond rev 1: the stamps (`generated`, `verified`, `stale_after`) of every concept other than the one under `recorded` are the same as before; `recorded` and the log's new entries are what the plan says; every line under `read` really changed and every changed line of an authored knowledge page is under `read`; every line under `unsure` is really unchanged and holds the old number; a dry run and the real run can be compared (folders, paths, mentions). Tools stay in `tests/tools/`, documented in the wiki's workflows page (Test). No change under `src/` or `bin/`.
