---
type: Wiki Page
title: Glossary
description: "novadev's own vocabulary as the code uses it — batch, todo, brief, record, gate, lock, waypoint, feature, concept, actor, trust tier, stale, drifted, test task and round, hub, known debt, debt budget, raise, placement, grace period, derived block — with the file or constant that defines each."
tags: [glossary, vocabulary, terms, records, knowledge, metrics]
sources:
  - resource: repo:src/lib.ts
  - resource: repo:src/work.ts
  - resource: repo:src/knowledge.ts
  - resource: repo:src/okf.ts
  - resource: repo:src/metrics.ts
  - resource: repo:src/debt-budget.ts
  - resource: repo:src/placement.ts
  - resource: repo:templates/skills/novadev-work.md
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-03T10:53:50+01:00 }
stale_after: 2027-03-03T10:53:50+01:00
---

# Glossary

The playbook's *Vocabulary* section (`templates/skills/novadev-work.md`) is the canonical
wording for agents; this page maps each word to the code.

## Work

- **Batch** — `todos/YYYY-MM-DD_N/` (`BATCH_RE`; `N` = same-day sequence, counting the
  archive). `novadev new` and `file-todo` pick the next free `N`.
- **Todo** — one folder in a batch, `NN-<slug>/`. A `00-program` todo is the batch's plan.
- **Brief** — the todo's input: a human's `.txt`/`.md` (+ screenshots), or `prompt.md`
  written by an agent/`file-todo` for a chat request. *Chat addendum*: a dated section a
  later message appends to a brief (`todo addendum`); `.brief-history/` keeps old briefs.
- **Ref** — how a todo is named: `2026-10-16_2/02-router`; `todo` also accepts
  `2026-10-16_2/02` or a slug word only one open todo has. Work is always cited by ref or
  id, never by path (archiving moves folders).
- **Record** — the agent's file in a todo: `ai_completed.md`, `ai_failed.md` (deferred,
  cancelled, merged, blocked), `ai_progress.md`. Its `**Feature:**`, `**Commits:**` and
  `**Date:**` lines are the authored links (`readField`).
- **Gate** — `ai_needstest.md`: work landed but a tester must still test it (`**Built by:**` names the builder). Outranks every
  other record (`todoState`) and is *not* terminal, so the batch cannot archive. Closed by
  `ai_confirmed.md` after review — or by `ai_testskipped.md` (`RECORD_TESTSKIPPED`) when the owner
  skipped the round (`novadev test-result skip`): not tested, the todo stays `completed`.
- **Todo state** — `open · progress · completed · failed · needstest · confirmed`, and the review
  gate's `changes · review · unmerged` (`src/review.ts`); terminal = completed, failed, confirmed
  (`TERMINAL_STATES`).
- **Recipient** — who a todo is addressed to: `"recipient"` in its `todo.json` — a team (`hq`:
  every actor `hq/…`) or one actor (`paperclip/tester`, `human:<id>`); `parseRecipient`, `answersTo`
  in `src/recipients.ts`. No recipient = **anyone's** (`ANYONE`, the word `--for` uses for those).
  Only the recipient starts it (`refuseOthersTodos`, `src/todo-recipient.ts`). `"recipients"` in
  `novadev.json` may name who can be addressed.
- **`.filed-from-chat`** — marker in a batch `file-todo` created; only such a batch, still
  untouched, is reused by later filings (`planBatch`). `--new-batch`, or `"batch": "new"` in the
  payload (`NEW_BATCH`), skips the reuse and opens the next batch of the day; one filing takes at
  most `MAX_PARTS` (8) parts (`src/todo-filing.ts`).
- **Free number** — the next feature id, batch name or todo number: one past the highest in this
  checkout, in every other worktree's checkout and on every local branch (`freeFeatureId`,
  `freeBatchName`, `freeTodoNumber` in `src/numbers.ts`). **Clash** — a number held twice (`Clash`,
  `numberClashes`): against the default branch a PROBLEM on the task branch, against a sibling a
  NEXT ACTION; two todos of one batch with one number are `sharedTodoNumbers`. Only what the task
  branch MADE can clash: a folder that was there, under the same name, where it left the default
  branch (the merge base) was not made on it. **Renumber** —
  `novadev renumber`: the folder moves and every reference under `.novadev/` follows. In its
  answer, `unsure` is a line it left as it was (older than the thing renumbered, or not
  attributable), `read` a changed line of a knowledge page for somebody to read, and `left` — of
  `renumber clashes` — a clash it did not renumber, with the reason (`src/renumber.ts`).
- **Grace period** — a fully recorded batch gets `completed.md` and stays in `todos/` for
  `archiveGraceDays` (default 3) before `sync` archives it.
- **Archive** — `archive/<year>/todos/<batch>/` and `archive/<year>/totest/<task>/rev<N>-<date>/`.
- **Postponed** — `postponed/<slug>.md` with `do-when` / `discard-if`; **spark** — a raw idea
  in `sparks/`.

## The lock

- **Lock** — on a todo, the unit of work: `todos/<batch>/<todo>/working.md`; on a whole batch (one
  developer, and every lock 0.17.0 wrote): `todos/<batch>/working.md` (`WORK_LOCK_FILE`). State `working` or `paused`,
  holder (agent actor, host, pid, session), `started`, `updated` (the heartbeat), last todo
  and phase. A todo is held by one lock, its own or the batch-root one that covers it
  (`todoHolders`). While a lock exists the batch is *in work*: never complete or archived, and
  `file-todo` never reuses it (`todo` writes wait only while the holder is live).
- **Waypoint** — one entry of the lock's trail, newest first: todo, loop phase
  (`LOOP_PHASES`, 0 ORIENT … 10 CLOSE), what is done, what is next.
- **Pause** — the last, exhaustive waypoint (`work pause`, `/novadev-pause`): stopped at,
  next, done, how to resume, open questions, plus the git state novadev captures itself.
- **Abandoned** — a `working` lock whose process is gone (same host) or with no heartbeat
  for 120 min (`STALE_AFTER_MINUTES`); `work start` takes it over without `--take`.

## Testing

- **Test task** — `totest/<task>/` (usually `FEAT-NNNN-<slug>`): `test-plan.md` with
  `## Scenario` sections (Expect (pass) / Watch for (fail)) and `test-results/`. One
  *living* task per feature, revised in place.
- **Round** — one pass of testing on a task (`revision`); a reviewed round archives as
  `rev<N>-<date>` (`roundDestination`, `src/archive.ts`). Status `awaiting-test` → `reviewed`. On a
  task branch a reviewed round stays in `totest/` until the merge — or until `totest --round` archives
  it there and opens the next (`archiveRound`).
- **Scenario file / review** — `test-result write` appends to `scenario-<N>.txt`;
  `test-result review` appends a dated block to `review.md`. Never overwritten. Both carry
  `**Tested by:**` when the payload names `by`.
- **Builder / tester** — the builder did the todo's work; the TESTER is an agent that did not
  (fresh session or sub-agent) and runs the round with `/novadev-test` (`templates/skills/novadev-test.md`):
  builds the tools, runs every scenario, closes the round. Builder ≠ tester is a playbook rule,
  not code: actors are `<tool>/<model>`, so two sessions of one model share an actor.
- **Escalation** — the tester's ask to a person for scenarios it cannot run, `test-result escalate`
  → `test-results/needs-human.md` (`ESCALATIONS_FILE`); open until each scenario has a result or
  is skipped (`escalations()` in `src/test-results.ts`). The only testing that waits on the human.
- **Round state** — `roundState()` in `src/test-queue.ts`: `tester` is `test` (scenarios left),
  `close` (every scenario has a result or is skipped) or null (only the human's asks are left).

## Knowledge

- **Bundle** — `.novadev/knowledge/`, an Open Knowledge Format 0.2 directory.
- **Concept** — one markdown file with OKF frontmatter; its path is its identity. Types:
  `Wiki Page`, `Guardrail`/`Gotcha`/`Decision`/`Guide` (memories), `Feature`; derived
  `work.md`/`tests.md` and `index.md`s are not hand-written.
- **Actor** — `human:<id>`, `<tool>/<model>` (an agent), `process:<id>`; `agent/unrecorded`
  marks content migrated from before 0.12.0.
- **Stamps** — `generated {by, at}`, `verified` events, `stale_after`; written only by
  `novadev knowledge log`, together with a `log.md` entry (*recording a change*).
- **Trust tier** — unverified / machine-confirmed / human-reviewed, from `verified`.
- **Stale** — past `stale_after` (review days per folder in `novadev.json` `knowledge.reviewDays`).
- **Drifted** — a `repo:` source has a commit dated after the concept was last written
  or verified. One merge counts as a check too (`sourceDrift` in `src/knowledge.ts`): the
  source's newest commit when that merge brought new stamps for the concept, brought only
  changes of the source made no later than those stamps, and the line had not changed the
  source since the branch left it. A plain commit, a squash, an import, a merge that changes
  the page without a stamp, or code from another merge never counts.
- **Feature** — `knowledge/features/FEAT-NNNN-<slug>/feature.md`: one capability, with
  `feature-status` (planned → in-progress → shipped → deprecated; OKF `status` is derived
  from it), `area`, `tags`, `touches` (owned paths) and relations (`depends-on`,
  `supersedes`, `superseded-by`, `conflicts-with`).
- **Link graph** — records name features and commits (authored); each feature's
  `work.md`/`tests.md` are derived from that (`novadev links --fix`, `sync`).

## Metrics and placement (opt-in)

- **Metrics command** — a shell command in `novadev.json` printing `{ debt, hubs }` JSON.
- **Snapshot** — `metrics/latest.json`, written by `sync`; compared with the last commit's.
- **Known debt** — `debt.known` in the snapshot: problems the project accepts for now.
- **Hub** — a file/folder that collects too much: from the snapshot's `hubs[].path`, else
  `hubs` in `novadev.json`.
- **Debt budget** — `debtBudget.maxKnown`; a **raise** (`**Raise:** 230 → 238` in a record's
  `## Debt` section, this round only) lifts it, and the ledger `debtBudget.raises` remembers it.
- **Budgets block** — the derived `## Budgets` block in a wiki page (default
  `architecture.md`) between `novadev:budgets` markers.
- **Placement** — a record's `## Placement` section: where new units went and why not on a
  hub; required (after `placementSince`) when the record's commits changed a hub file.

## Parallel work (0.16.0)

- **Default branch** — where work lands and the only branch that archives: `"defaultBranch"`
  in `novadev.json`, else `origin/HEAD`, else `init.defaultBranch` / `main` / `master`
  (`src/branch.ts`, `defaultBranch` in `src/git.ts`).
- **Sub-repo** — an independent repository nested in the project, listed by `"subrepos"`
  (`["repos/*"]`) and named by its folder; **`repo@hash`** — a record's way to name its commit
  (`irrippr@abc1234`); **`**Repos:**`** — the sub-repos a todo changed (`src/subrepos.ts`).
- **Registry** — `<git common dir>/novadev/`, shared by every worktree of a clone: `locks/<batch>.json`
  mirrors each lock (worktree, branch, holder, claims) so other worktrees see it (`src/registry.ts`);
  a todo's lock is `locks/<batch>.<todo>.json` (`unit: "todo"`); a 0.17.0 lock on part of a batch
  is `locks/<batch>@<worktree hash>.json` (read, never made new).
- **Covers** — the todos a lock holds: one for a todo's lock; for a 0.17.0 part-lock the `covers:`
  list in working.md; null/absent = the whole batch. Two locks of one batch collide when either covers
  the whole batch or they share a todo.
- **Claim** — a path a batch in work owns (its features' `touches:`, `--claim`, `work claim`;
  `irrippr:ps/` for a sub-repo). Overlapping claims across worktrees are refused: one owner per file.
  Inside a worktree novadev made, a batch claims the worktree's claims plus `--claim`, never its
  features' folders; `novadev worktree claim` adds to a worktree's claims; the gate reads both.
- **Review** — `ai_review.md`: a reviewer's APPROVE / CHANGES on a finished todo (`novadev todo
  review`). **Team mode** — `"team": true`: completed = approved + merged (the record's commits on
  the default branch).
- **Worktree (novadev's)** — `novadev worktree create <name>`: the project's checkout at
  `<dir>/<name>` plus worktrees of the named sub-repos, one branch, claims; **gate** — its checks
  before a merge request; **mr** — the request's text; the **lead's merge** — all or nothing
  (`git merge-tree` first), sub-repos before the project (`src/worktree.ts`).
- **Merge rules** — novadev's block in `.gitattributes`: the log merges by `union`, derived files
  by the **`novadev-derived`** driver (keep ours; defined in the clone's git config by deploy).
  **After-merge** — `novadev sync --after-merge`: repair the log, sync, commit `.novadev/`.

## Bookkeeping words

- **Derived block / file** — content novadev regenerates (`<!-- novadev:<name>:begin -->`
  … `end`, or a whole file); never hand-edited.
- **Managed file** — carries "managed by `novadev deploy`"; deploy overwrites it.
- **NEXT ACTIONS / WAITING ON A TESTER / WAITING ON THE HUMAN** — the lists `sync` prints
  (beside WAITING ON REVIEW OR MERGE and ADDRESSED TO A RECIPIENT).
- **Adapter** — a thin per-agent pointer to a playbook (`.claude/skills/*/SKILL.md`,
  `.cursor/rules/novadev.mdc`, the marked sections of `AGENTS.md`/`CLAUDE.md`).
