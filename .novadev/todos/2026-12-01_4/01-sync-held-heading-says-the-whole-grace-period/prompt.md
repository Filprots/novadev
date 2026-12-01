# prompt — sync-held-heading-says-the-whole-grace-period

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## `novadev sync` says "held in todos/ for 3 more day(s)" above batches whose waiting time is already over

File a todo: `sync --check` says "held for 3 more day(s)" above batches whose waiting time is already over. (The agent proposed this item in its report of 2026-12-01; the owner answered "yes".)

## Context from the conversation

Read in `src/sync.ts` (the block that prints "complete, held in todos/ for ${grace} more day(s) so recent work stays visible:"): `grace` is `archiveGraceDays(nd)` — the whole waiting time set in `novadev.json` — and the list under the heading is every batch in `todos/` that has `completed.md`. Each line then says the real dates ("done <date>, archives <date>"). So the heading is wrong in two cases. (1) A batch that was finished two days ago is said to be held "for 3 more day(s)": the number is the setting, not what is left. (2) Where nothing is archived — `novadev sync --check`, and `novadev sync` on any branch that is not the default branch — a batch whose archive date has passed stays in `todos/` and stays under that heading, with an "archives" date in the past. The agent saw case 2 on 2026-12-01 on a task branch of this repository. A direction, not a decision: a heading without a number ("complete, held in todos/ so recent work stays visible:"), and per batch what is true — the date while it is ahead, and "the next `novadev sync` on the default branch archives it" once it has passed. Tests assert the heading whole: search `tests/` for "more day(s)". The README and the playbooks may quote it too (`tests/docs.test.ts` keeps them true to the code).
