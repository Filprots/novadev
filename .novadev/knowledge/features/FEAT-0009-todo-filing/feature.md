---
type: Feature
id: FEAT-0009
title: "Filing a todo from chat"
description: "Turn what a person says in a chat (terminal or phone) into real todo folders — their words as a prompt.md brief, their screenshots copied in — with `/novadev-file-a-todo` and its command half, `novadev file-todo plan` and `file <payload.json>`."
feature-status: shipped
status: stable
area: work
created: 2026-11-10
tags: [file-todo, chat, intake, prompt-md, attachments, screenshots, filed-from-chat, batch-reuse, new-batch, max-parts]
touches: [src/file-todo.ts, src/todo-filing.ts, templates/skills/novadev-file-a-todo.md, tests/file-todo.test.ts]
depends-on: []
supersedes: []
superseded-by: []
conflicts-with: []
sources:
  - resource: commit:5c9f453
  - resource: commit:dc73f7e
  - resource: commit:6655fee
  - resource: todo:2026-11-12_1/05-file-todo-new-batch
generated: { by: claude-code/claude-fable-5-2, at: 2026-12-01T16:09:59+01:00 }
stale_after: 2027-12-01T16:09:59+01:00
---

# FEAT-0009 — Filing a todo from chat

## What it does

- The playbook rule (phase 1, INTAKE): a chat request that changes the project and that no
  open todo covers becomes a todo before work starts.
- `/novadev-file-a-todo` (the companion playbook) shapes what the person said into one or
  more todos, shows the split, and waits for a yes.
- `novadev file-todo plan` answers (JSON) which batch the todos would land in and the next
  number: today's newest batch is reused only if a conversation created it (it carries
  `.filed-from-chat`), no todo in it has a record, and nobody holds its lock; otherwise a
  new batch.
- `novadev file-todo file <payload.json>` — `{ "parts": [ { slug, title, request,
  context?, attachments? } ] }`, at most 8 parts — creates the folders, writes each
  `prompt.md` brief, copies attachments in (never over a name novadev owns), and answers
  JSON (with `missingAttachments` when a file was not there).
- `--new-batch` on `plan` and on `file`, or `"batch": "new"` beside `parts`, files into a
  fresh batch even when one could be reused: for todos that are a piece of work of their
  own, which must not share a batch with what is already there. The new batch carries the
  marker, so the next filing without the option lands in it. Any other `"batch"` value and
  any option the command does not know are refused, and nothing is filed.
- A filing of more than 8 parts is refused with what to do: file the first 8, then the
  rest in a second call, which lands in the same batch (with `--new-batch` in the first
  call only). `/novadev-file-a-todo` names the limit and says when to ask for a new batch.

## How it works

`src/file-todo.ts` is the thin CLI; `src/todo-filing.ts` owns the rules prose gets wrong:
batch reuse, numbering, slug normalising, the brief's shape, attachment names, and
**defanging** `**Feature:**`/`**Commits:**` lines quoted from an old record (an unknown
FEAT id in a brief is a hard `sync` failure). `src/todo.ts` (FEAT-0015) reuses its attachment
copying.

## Progress

- 2026-08-19 — 0.2.0 (commit 5c9f453): the chat-initiated work rule in the playbook
- 2026-09-09 — landed in 0.9.0 (commit dc73f7e): `novadev file-todo` and `/novadev-file-a-todo`
- 2026-10-25 — 0.14.0 (commit 6655fee): never files into a batch someone holds the lock of
- 2026-11-24 — a part may carry `recipient`, and `file-todo plan` answers the project's `recipients` ([FEAT-0024](../FEAT-0024-todo-recipients/feature.md); `2026-11-24_1/01-todo-recipient`)
- 2026-12-01 — `--new-batch` / `"batch": "new"` start a fresh batch; unknown options are refused; the 8-part limit is in the playbook and its refusal says how to file the rest (`2026-11-12_1/05-file-todo-new-batch`)
- 2026-12-01 — the batch name and the todo number come from the whole clone (every worktree and local branch); a todo's number is one past the highest of its batch, not a count of its folders ([FEAT-0025](../FEAT-0025-unique-numbers-and-renumber/feature.md); `2026-11-29_1/01-parallel-worktrees-same-numbers`)

## Open questions

- Batch reuse versus the lock is tested in `tests/work.test.ts` and `tests/todo-locks.test.ts`; the new batch, the numbering after the archive, unknown options and `MAX_PARTS` in `tests/file-todo.test.ts`. Defanging and the placement of attachments have no automated test.

---

The work that built it and the human test rounds that checked it: [work.md](work.md) ·
[tests.md](tests.md) — both derived by `novadev sync`.
