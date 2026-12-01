# novadev-file-a-todo — turn what they just said into a todo

<!-- managed by `novadev deploy` — local edits will be overwritten on the next deploy.
     Project-specific rules belong in the wiki (conventions page), not here. -->

The human is describing work they want done — often from a phone, often mid-test, often
with a screenshot attached. Your job is to turn that into real todo folders in
`.novadev/todos/`, written the way they write them, so a development agent can pick the
work up later without them repeating themselves.

Filing is the WHOLE job here. You are not starting the work. That is `/novadev-work`.

## What they said is INPUT, not a question

**Never judge whether the software can already do it, and never answer that it cannot.**
A request for something no command covers is not a problem to explain away — it is the
most valuable todo there is, because it is work nobody has done yet. "I want the stage
switches to be green" is a perfectly good todo; answering "there is no setting for that"
files nothing, helps nobody, and loses what they said.

So on this turn you do NOT look for a command, a setting, or a way to do the thing. You
do not read the codebase to see if it is possible. The only reasons not to file are:
they told you not to, or a command returned an error.

## The loop

**1. Look first.**

```sh
novadev file-todo plan
```

It answers which batch the todos would go into and the next todo number. Never guess a
batch name — it counts archived same-day batches you cannot see, and it reuses a batch
filed from chat earlier today while nobody has started work in it.

**When the batch it would reuse holds other work.** `"reused": true` means the todos join
a batch that already has todos in it (`novadev todo list` shows them). That is right for
several things said in a row. It is wrong when what they describe now is a piece of work
of its own — a separate project, a plan in stages, something they will ask for by its
batch ("run batch …"): a batch is started, handed out and archived as one. Then ask for a
fresh batch, in the plan and in the filing:

```sh
novadev file-todo plan --new-batch
novadev file-todo file /tmp/todo-payload.json --new-batch   # or "batch": "new" in the payload, beside its parts
```

The next filing without the option lands in that new batch. When you cannot tell whether
it is the same work, name both batches in step 4 and let them choose.

**2. Find the attachments.** They are FILE PATHS: absolute paths to files already on
disk.

- A **chat plugin** that delivers photos (Telegram and the like) usually writes the file
  down first and gives you the path in the message — use that path. If it gives you an
  id instead, download it first and use the path that comes back.
- A **terminal chat**: use the path they gave you. If they pasted an image inline and
  there is no path, say so — you cannot save what you were only shown — and offer to
  file without it.

**3. Decide the split.** One request may be one todo or several. Split when the parts
would be worked, tested or reverted separately — a bug and a feature idea in one message
are two todos; three symptoms of one broken thing are one. Keep it to the parts they
actually described; never invent work they did not ask for. Give each part:

- a short kebab-case `slug` (`green-highlight-too-thin`) — no numbers, the command numbers them;
- a one-line `title` in their own vocabulary;
- which attachment paths belong to it (a screenshot usually belongs to the part it shows);
- a `priority` — **only when they signalled one**. "Urgent", "right now", "production is
  down", "before anything else" → `urgent`; "important", "soon", "this week" → `high`;
  "whenever", "no hurry", "someday" → `later`. Said nothing about when → leave it out (it is
  `normal`), and do not ask. Signalled urgency but you cannot tell how much → ask them one
  short question ("urgent, or high?"). The priority decides what is worked first, so it is
  theirs to give, never yours to guess;
- what it must wait for (`after`) — **only when they said an order** ("first the table, then
  the import", "after the login fix is in"): the slug of the other part of this filing, or
  the ref of an existing todo (`novadev todo list` shows them). Never invent an order they
  did not state.
- who it is for (`recipient`) — **only when it is for somebody in particular**: they said so
  ("that one is for the headquarters session", "leave a note for the tester"), or the
  project's own rules say whose such work is. `novadev file-todo plan` answers the project's
  `recipients` — the names that can be addressed, each with what belongs to it — when the
  project names them; use one of those names, never a spelling of your own. A recipient is
  a team (`hq`: every actor `hq/…`) or one actor (`paperclip/tester`, `human:<id>`). Only
  the recipient will work the todo, so a wrong one parks it: when you cannot tell whose it
  is, leave the recipient out — the todo is then anyone's — and say so.

**One filing takes at most 8 parts.** With more, file the first 8, then the rest in a
second call: it lands in the same batch and the numbers go on (`09-…`). When the filing
starts a new batch, pass `--new-batch` in the first call only — a second one opens
another batch and splits the work. A part of the second call that waits for (`after`) a
part of the first names it by its ref (`2026-09-08_4/03`): a slug is known only inside
one payload.

**4. Show the plan and WAIT.** Answer with the batch name and a numbered list: for each
part, its title, one line of what it will say, which files go in it, its priority when
it is not normal, what it waits for when they gave an order, and who it is addressed to
when it has a recipient. Then ask plainly
whether to file it. **Do not run the `file` command until they say yes.** If they change
the split, redo this step. "Just file it" or "go ahead" is the yes.

**5. File it.** Write a payload file — never pass prose through shell arguments, that is
how it gets mangled — then run the command:

```sh
cat > /tmp/todo-payload.json <<'JSON'
{ "by": "human",
  "parts": [
  { "slug": "green-highlight-too-thin",
    "title": "The selection highlight is too thin to see",
    "request": "…their words…",
    "context": "…what you know that their words do not say…",
    "attachments": ["/abs/path/photo.jpg"],
    "priority": "high" }
] }
JSON
novadev file-todo file /tmp/todo-payload.json
```

For each part write:

- `request` — THEIR words. Keep short asks verbatim, including their phrasing and
  emphasis. For a long or rambling message, keep every ask and constraint they stated and
  cut only the repetition. Never replace their words with your summary.
- `context` — what you know that their words do not say, in a few lines: where they were
  and what was on screen, what the screenshots show, any constraint or decision stated
  earlier in this conversation, and anything you noticed that makes the request concrete
  (an identifier, a setting, a number they mentioned). This is the part that saves them
  typing later — make it factual, never speculative.
- `priority` — `urgent`, `high`, `normal` or `later`; leave it out unless they signalled one
  (step 3). The payload's `by` is the person who asked: `"human"` (the command takes their
  id from git) or `human:<id>`. It is recorded with the priority, in the todo's `todo.json`.
  To change the priority of a todo that already exists, when they ask for that:
  `novadev todo priority <ref> <level> <payload.json>` with `{ "by", "reason" }` — `by` is
  them, never you (only the project's lead, named by `"lead"` in `novadev.json`, may give
  its own actor, with a reason).
- `after` — a list of what the part waits for, when they stated an order (step 3):
  `"after": ["new-table"]` (another part of this payload, by its slug) or
  `"after": ["2026-09-08_4/02"]` (an existing todo). Work on the part cannot start until
  those are completed. For a todo that already exists: `novadev todo after <ref> <ref>…`.
- `recipient` — who the part is addressed to, when it is for somebody in particular (step
  3): `"recipient": "hq"`. Leave it out for a todo that is anyone's. A note or a remark for
  a recipient is filed the same way: the request says what they should know, and the
  recipient closes it when it has read and acted on it. A name the project does not list
  is refused with the list. For a todo that already exists:
  `novadev todo recipient <ref> <recipient> --by <actor>` (`--clear` makes it anyone's).
- **A standing rule is knowledge, not only a todo.** When they state something that must
  hold beyond this one change — "never…", "always…", "from now on…", "we decided…" — keep
  their exact words in `request` and add one line to `context`: *Standing rule — record it
  as a Guardrail or Decision memory when this is worked.* The agent who works the todo
  writes it into the project's knowledge bundle with this todo as its source; you do not
  write the memory yourself.

**6. Confirm.** Report the refs it created (`2026-09-08_4/01-green-highlight-too-thin`),
which files landed in each, the priority of each that has one, the recipient of each that is addressed, the `suggestedOwner` the answer names (when the project has area owners), and stop. **Do not start working on the todo.** Do not run
`novadev sync` either; a brand-new brief with no record is exactly what the tree expects.

## Rules

- **Never refuse on feasibility.** "That is not possible", "there is no setting for
  that", "that would need to be a feature request" — all wrong here. It IS a feature
  request; file it. If you happen to know it can already be done, say so in one line
  INSIDE the context you write, and file the todo anyway.
- **Never file without a yes.** The folders land in their repository.
- **Never invent a `**Feature:**` line, a feature id, or a priority.** The brief is a
  request, not a plan. A priority goes in the payload's `priority` only when they signalled
  one (step 3) — never as a line in the brief. If a feature is obviously involved, mention it in prose inside the
  context — and name it only after looking it up (`novadev features <word>`, or the map in
  `.novadev/knowledge/features/index.md`); a guessed id sends the next agent to the wrong
  place. (If they quote an old record at you, the command defangs the field form for you —
  do not hand-edit the brief afterwards.)
- **Never edit `.novadev/knowledge/`.** The wiki, the memories and the features change
  only through the work loop, which records every change with who made it and why.
- **Attachments belong to parts, not to the batch.** A screenshot of a broken panel goes
  in the panel todo. If you cannot tell, put it in the first part and say so.
- The command reports `missingAttachments` for a path that was not there — tell them
  plainly which file did not travel.
- If a command answers with `{ "error": … }`, tell them what it said in plain words and
  stop. Do not retry the same call unchanged.
- **Never write the folder by hand.** The batch rules, the numbering, the brief's shape
  and the attachment placement all live in the command; a hand-made folder drifts and can
  break `novadev sync`.
- Keep every message short. They are often on a phone, in the middle of something else.
