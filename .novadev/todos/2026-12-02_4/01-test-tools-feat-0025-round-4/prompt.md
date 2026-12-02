# prompt — test-tools-feat-0025-round-4

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## Test tools for round rev 4 of FEAT-0025-unique-numbers-and-renumber

The test plan of round rev 4 says about the tools: "TO BRING UP TO DATE, by you: `lock-cases.sh` and `renumber-check.ts` were written for the answers of rev 3 — several cases are refused now, and `renumber batch` has a second path (two batches of one name in one checkout: only what is certain follows, the rest is under `unsure`)."

## Context from the conversation

Filed by the tester of the round (playbook /novadev-test, step 3: building tools changes the repository, so it is work). What the round needs: `tests/tools/lock-cases.sh` for the refusals of rev 4 (a todo another place has, a lock that is only a file) and for the cases the round adds; `tests/tools/renumber-check.ts` for a batch renamed while the archive of the same checkout has a batch of that name; whatever driver the scenarios of the archived batch and of the locks need. Tools stay in `tests/tools/`, documented in the wiki's workflows page (Test). No change under `src/` or `bin/`.
