# ai_confirmed — sync-held-heading-says-the-whole-grace-period

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed
**Feature:** FEAT-0004
**Tested by:** claude-code/claude-fable-5-2-tester

## What the tester found
Round rev 3. The review of the whole round — every scenario, every finding, the tools — is in `2026-12-01_6/01-renumber-todo-takes-no-notice-of-locks` (`ai_confirmed.md`). This todo is scenario 7.

- **Scenario 7 — pass.** On a copy with seven finished batches in `todos/` (today 2026-12-02, the setting 3): on a task branch `novadev sync --check` and `novadev sync`, and on main `novadev sync --check`, print "complete, held in todos/ for 3 day(s) after it is done, so recent work stays visible:" and per batch "✓ 2026-11-12_1 — done 2026-12-01, archives 2026-12-04". With one batch set back two weeks: "✓ 2026-12-01_1 — done 2026-11-17, held until 2026-11-20: the next `novadev sync` on the default branch archives it" in all three; on the task branch `novadev sync` also says "not archived here — this is branch t, not main; main archives 1 item(s) after the merge". `novadev sync` on main archived it ("archived: 1 item(s)") and it is no longer listed. No line says "more day(s)"; no batch past its date says "archives <a date in the past>". (`scenario-7-s7-evidence.txt`)

## Tools built for it
none — `tests/tools/copy-project.sh` and the commands themselves were enough.

## Escalated to the human
none

## Off-script findings
- The riskiest thing this todo's gate named ("wrong if something else holds the batch back"), tried: a lock cannot hold a finished batch back — `novadev work start` on a todo of it is refused ("Batch 2026-12-01_2 is finished (completed.md) — a new request gets a new batch …") — and `novadev sync` on main archived the batch as the line had promised.
- The setting changed after the batches were finished (`archiveGraceDays` 7): heading and dates follow it ("for 7 day(s) …", "archives 2026-12-08"). On the day itself (`archiveGraceDays` 1): a batch done yesterday reads "held until 2026-12-02: the next `novadev sync` on the default branch archives it" and is archived by it; a batch done today "archives 2026-12-03".
- One case where a line under this heading is not true, and not this todo's doing: a batch whose name is already in the archive is listed "✓ … archives <date>", and on that date `novadev sync` on main stops with "archive already contains …" → `2026-12-02_3/01-clash-with-an-archived-batch-lands-through-the-m` (filed for the numbers, FEAT-0025).

## Conclusion
The heading says the setting, each batch says its own date, and a batch past its date says where it will be archived — true on a task branch, on the default branch, with `--check` and without.

## Follow-ups
none
