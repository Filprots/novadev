# prompt — test-tools-feat-0025-round-3

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## Test tools for round rev 3 of FEAT-0025-unique-numbers-and-renumber

The test plan of round rev 3 says about the tools: "TO BRING UP TO DATE, by you: `renumber-check.ts` expects 'every changed line under `read`, up to 40' and no `read` from a batch or a todo. Now a batch and a todo answer `read`, every changed page is named, and an entry with line 0 says how many more lines of a page changed. The wiki's paragraph about the tool says the old rule too."

## Context from the conversation

Filed by the tester of the round (playbook /novadev-test, step 3: building tools changes the repository, so it is work). What the round needs: check 10 of `tests/tools/renumber-check.ts` for the new `read` rule (a feature, a batch and a todo; every changed page named; the count of each `line: 0` entry right; at most 40 lines with a real number, unless there are more pages than that); whatever driver the scenarios of locks need. Tools stay in `tests/tools/`, documented in the wiki's workflows page (Test). No change under `src/` or `bin/`.
