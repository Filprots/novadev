# novadev

A **framework/language/IDE/agent/LLM-agnostic structured development system**.
One command deploys a git-tracked folder tree + one agent playbook into any project.
From then on you write task briefs; the agent runs a fixed loop that does the work,
records it, registers the feature, hands what its own tests cannot show to a tester agent
(which builds the tools it needs and asks you only for what it truly cannot run), keeps the
knowledge true, and archives what is finished. The folder becomes the development history.

The project's knowledge — its wiki, its memories, its features — is one
[Open Knowledge Format](https://github.com/GoogleCloudPlatform/open-knowledge-format)
(OKF 0.2) bundle from day 0: plain markdown files any agent or tool can read, each saying
who wrote it, who checked it, where it came from and when it is due for a re-check, with a
log of every change. See *Knowledge* below.

## Install

Requires [Bun](https://bun.sh) (>= 1.4: novadev reads YAML frontmatter with Bun's own parser, so it needs no dependencies).

```sh
git clone https://github.com/Filprots/novadev.git
cd novadev
bun link          # registers the `novadev` CLI globally
```

The CLI runs straight from the clone, so upgrading is just:

```sh
cd novadev
git pull          # then, in each project: `novadev migrate-repo`, then `novadev deploy`
```

## Use

```sh
cd your-project
novadev deploy    # creates .novadev/ — the knowledge bundle included — + the four playbooks + agent adapters
```

Then:

```sh
novadev new fix-login add-dark-mode   # scaffold todos/2026-08-16_1/{01-fix-login,02-add-dark-mode}/
novadev sync                          # the close-out: measure (if set), derive, archive, validate, list what's left
novadev totest                        # what needs YOUR hands-on testing
novadev status                        # is a work cycle on? then open todos + record states, postponed, health
novadev status --json                 # the same as data (a tool, a chat bot); totest --json too
novadev todo list --state open        # open todos with their titles, by priority; `todo show <ref>` gives one as JSON
novadev todo priority <ref> urgent --by human:<id>   # a person's decision (or the lead's): urgent | high | normal | later
novadev todo priority --changed-since <date>         # who changed which priority, when and why (--by-agent, --json)
novadev todo after <ref> <ref…>       # the todos it waits for; `work start` refuses it until they are completed
novadev owners src/auth/login.ts       # who owns a path or a feature area, and who must review it (see Area owners)
novadev work start 2026-08-16_1/02    # take a todo's lock (agents do this; see Work in progress)
novadev features --touching src/auth  # which features already own this code (conflict pre-flight)
novadev features --hubs               # which features lean on each hub (see Placement)
novadev knowledge                     # what the knowledge bundle holds: types, trust, what is stale
novadev knowledge magic link --stale  # search it; --type, --tag, --tier, --stale and --drifted filter
novadev knowledge log events.json     # record changes: each concept's stamps + its log entry
novadev migrate-repo                  # upgrade an older .novadev/ layout to this version
```

Most of the time you do not type any of these — you talk to the agent, and it runs
them. Six slash commands come with the deploy: `/novadev-work` (do the work),
`/novadev-test` (be the tester of a round another agent built),
`/novadev-file-a-todo` (file what you just said), `/novadev-what-to-test` (walk what the
tester asked of me), `/novadev-test-review` (write up testing you already did),
`/novadev-pause` (stop where we are; the next `/novadev-work` picks up from there).

## Upgrading

`.novadev/novadev.json` records the version the repo's layout is at. After pulling a
newer novadev, run `novadev migrate-repo`: it applies every migration the repo has not
reached yet, in order (a repo at 0.5.0 runs 0.5.0→0.6.0 then 0.6.0→0.7.0), and stamps
the new version. `--dry-run` previews the moves; it refuses to run on a dirty working
tree so the migration lands as a reviewable diff of its own. Then `novadev deploy` to
refresh the playbook, and `novadev sync`. Both `sync` and `doctor` tell you when a
repo is behind, and `deploy` refuses to run until `migrate-repo` has: deploy stamps the
new version, and a current stamp would make `migrate-repo` skip the migrations.

0.10.0 adds two settings to `novadev.json`, `metrics` and `debtBudget`. `migrate-repo` writes
both as `null`, which means off; see *Metrics and the debt budget* below to turn them on.
0.11.0 adds two more: `hubs`, written as `null` (off), and `placementSince`, set to the day
`migrate-repo` runs; see *Placement* below.

0.12.0 moves `wiki/`, `memories/` and `features/` into `.novadev/knowledge/`, one Open
Knowledge Format bundle. `migrate-repo` gives every page, memory and feature OKF
frontmatter: a memory's `kind` becomes its `type` (a kind outside the four is left for an
agent to choose), a feature's `status` becomes `feature-status`, and each old `INDEX.md`
one-liner becomes that file's `description` — the INDEX.md files go, because `index.md` is
derived now. Who wrote and checked the old content was never recorded, so its stamps say
`agent/unrecorded`; their dates come from the files and git. It also adds `"knowledge":
{ "reviewDays": … }` to `novadev.json` and starts `knowledge/log.md`. Then `novadev deploy`
and `novadev sync`, and let an agent work the list sync prints.

0.13.0 changes no layout: `migrate-repo` only stamps the version (and `novadev deploy` on a
0.12.0 repo stamps it too). A `novadev.json` from 0.12.0 means what it meant. The new
settings are opt-in: `"knowledge"` may give review days to any top-level folder of the
bundle, and to `"*"` for the rest, and `"folders"` gives a folder the project adds its line
in the map. One check is new for everyone: `novadev sync` lists a concept whose `repo:`
source changed after the concept was last checked. A bundle that cites no `repo:` source
sees nothing new. See *Knowledge* below.

0.14.0 changes no layout either: `migrate-repo` only stamps the version. It adds a fifth
playbook, `/novadev-pause`, and the lock of a batch in work, `todos/<batch>/working.md`,
which `novadev deploy` teaches the agents (see *Work in progress* below). A repo with no
lock behaves exactly as before; the one visible change is that `novadev status` starts
with whether a work cycle is on.

0.15.0 changes no layout: `migrate-repo` only stamps the version. It is for tools that run
novadev for a person who is away from the repository (a chat bot on the same computer):
`novadev status --json` and `novadev totest --json` give the stock-take and the test queue
as data, and `novadev todo` works one todo at a time — `list`, `show <ref>` (the brief and
its records), `addendum <ref> payload.json` (a dated *Chat addendum* to an open todo's
brief, the playbook's intake rule; with `attachments`, files the person sends later — a
screenshot for a todo filed without one — are copied into the todo folder as filing copies
them, and named in the addendum), `edit <ref> payload.json` (the brief's title, request or
context changed as the person asked; the previous brief kept in the todo's `.brief-history/`
and the change noted at the end, dated) and `cancel <ref> payload.json` (an `ai_failed.md` of
the *cancelled* kind). A ref is `2026-10-16_2/02-…`, `2026-10-16_2/02`, or a word only one open
todo has. The writes refuse a todo with a terminal record or a test gate (that is a new
todo) and a batch an agent holds right now.

0.16.0 changes no layout: `migrate-repo` only stamps the version. It is for several agents at
once: parallel branches, git worktrees, and super-repos whose sub-repos are repositories of
their own (see *Parallel work* below). `novadev deploy` now also writes a managed block into
the project's `.gitattributes` and defines the `novadev-derived` merge driver in the clone's
git config. Run it once in every clone, so that merges of novadev's own files do not
conflict. The new settings are all off when absent: `defaultBranch`, `subrepos`, `team` and
`worktree`. Three things change for everyone:

- `novadev sync` archives only on the default branch.
- A completed todo whose `ai_review.md` says CHANGES is open again.
- Every `novadev work` command also mirrors the batch's lock into
  `<git common dir>/novadev/locks/`, so other worktrees see it.

0.17.0 changes no layout: `migrate-repo` only stamps the version; run `novadev deploy` after it
so the playbooks learn the new commands. It is for more builders at once in one project:

- The worktree gate also accepts the files a batch locked in that worktree claims
  (`novadev work claim` after the worktree was made).
- `novadev work start <batch> --todo <nn|slug>` locks part of a batch; another worktree can lock
  another part of the same batch. A lock written by 0.16.0 is a lock on the whole batch.
- A batch started inside a worktree claims only that worktree's files, not the folders its
  features touch; `novadev worktree claim <name> <path…> [--allow-overlap]` adds files later.
  A claim is judged once, when it is added.
- `novadev test-result skip <payload>`: the person skips scenarios (or the rest of a round), the
  round closes without a confirmation, and its todos get `ai_testskipped.md`.

0.18.0 changes no layout: `migrate-repo` only stamps the version; run `novadev deploy` after it
so the playbooks learn the new commands. It is for a team working in parallel: the todo is the
unit of work, conflicts are caught at the merge, and todos carry priority and order. Two things
change for everyone:

- **The unit of work is the todo.** `novadev work start <batch>/<todo>` locks one todo, in
  `todos/<batch>/<todo>/working.md` (registry `locks/<batch>.<todo>.json`);
  `work start <batch> --todo <nn>` is now that same lock, one per todo. `work start <batch>` alone
  still locks the whole batch for one developer. Locks and registry entries written by 0.17.0 and
  earlier — whole-batch and `covers:` — keep working until they are stopped. `status`,
  `status --json`, `todo list` and `todo show` say per todo who holds it.
- **`novadev worktree merge <name> --yes` checks the merged result first.** It merges the default
  branches into the branch, in the worktree, runs the gate there, and only then lands it; one
  merge at a time per clone. `novadev worktree queue add|list|run|remove` lines approved
  worktrees up and lands them one after another the same way.

Everything else is new and off, or empty, until you use it: a todo's priority
(`novadev todo priority`) and "do after" links (`novadev todo after`), kept in the todo's
`todo.json`; and the settings `"lead"`, `"owners"`, `"claims": "notice"` with `"protectedPaths"`,
`"wipLimit"`, `"wipCountsPaused"` and `"wipExempt"` — all read from the main checkout's `novadev.json`. Give
every developer or agent its own actor id (`--agent`, `by`) before turning on the limit, the
owners or the lead: those rules tell people apart by it. The JSON outputs only gain keys.

Since 2026-11-24 (still 0.18.0: no layout change, nothing to migrate; run `novadev deploy` so the
playbooks learn it) a todo may name its **recipient** — `"recipient"` in its `todo.json`, a part's
`"recipient"` when filing, `novadev todo recipient`, `novadev todo list --for`, and the optional
setting `"recipients"`. Off until a todo is addressed: a todo without a recipient is anyone's,
and a project that addresses none prints as before. The JSON outputs gain `recipient` on every
todo and `addressed` in `status --json`. And `novadev test-result write` takes any scenario
number a plan has (it stopped at 99). See *Recipients* below.

Also since 2026-11-24 (still 0.18.0; run `novadev deploy`): **testing is a tester agent's job,
not the human's.** An open test round waits on a TESTER — an agent that did not build the work,
running the new `/novadev-test` playbook — and `novadev sync` lists it under **WAITING ON A
TESTER**, no longer under WAITING ON THE HUMAN nor as a REVIEW in the builder's NEXT ACTIONS. The
human is waited on only for what the tester escalates: `novadev test-result escalate`
(`test-results/needs-human.md`). `test-result write` and `review` take `"by"` (who tested); the
JSON of `totest --json`, `status --json` and `test-result tasks` gains `tester`, `untested` and
`needsHuman`, and `readyForReview` now means *every scenario has a result*. Open rounds of an
existing project keep their layout and go to a tester as they are. See *Testing* below.

Also since 2026-11-24, for a project that moved repositories: `"commitsSince": "<day>"` (records
dated before it are not asked for their commits) and the meaning of an empty `"subrepos": []`
(the project has no sub-repos: a `**Repos:**` line is free text). Both opt-in; see *Sub-repos*.

Since 2026-12-01 (still 0.18.0; run `novadev deploy`): **a new feature id, batch name and todo
number is one past the highest in every worktree and local branch of the clone**, not only in the
checkout that asks, and `novadev sync` says when a number is held twice. On a task branch, a number
the default branch gave to something else is now a PROBLEM, so `sync --check` and the worktree gate
fail there until `novadev renumber clashes` (new) has cured it; two todos of one open batch with
one number are a NEXT ACTION. A project with one checkout numbers and prints as before. See
*Numbers in parallel worktrees* below.

Since 2026-12-10 (still 0.18.0: no layout change, nothing to migrate; run `novadev deploy` in every
clone, then commit `.gitattributes`): **every concept of the knowledge bundle merges with the
`novadev-concept` driver.** Two branches that both recorded a change to one page no longer
conflict on its stamps (`generated`, `verified`, `stale_after`) when their changes sit in
different parts of the page; a real conflict still stops the merge. Until deploy has run,
`novadev sync` says the merge rules are an older novadev's. See *Merging parallel branches*
below.

Since 2026-12-01 (still 0.18.0; run `novadev deploy` so the playbooks learn it):
`novadev file-todo plan --new-batch` and `file <payload> --new-batch` (or `"batch": "new"` in the
payload) file into a fresh batch instead of the one a conversation filed earlier that day. Without
the option nothing changes. `file-todo` now refuses an option it does not know (it passed one over
in silence), and a `"batch"` in the payload that is not `"new"`.

Also since 2026-12-01 (still 0.18.0; run `novadev deploy`): `novadev totest --round <task>` opens the
next round on a task branch. It archives a round that is closed (reviewed) and still in `totest/`
— where the default branch would have put it — and revives the next revision from it; before, it
refused with "still holds unreviewed results". A todo whose `ai_needstest.md` names a closed round
is now a problem in `sync` and `doctor`, with what to do. Rounds, records and locks keep their
layout; on the default branch `sync` archives as before.

Since 2026-12-02 (still 0.18.0; run `novadev deploy`): `novadev renumber todo` refuses a todo that is
in work where its lock would guard one name only — in work in another worktree, or in work here while
the default branch or a sibling worktree has it under the same name. `novadev renumber clashes` says
such a refusal under `left` and renumbers the rest. A batch and a todo answer `read` as a feature
does. A gate that fails on `novadev sync --check` quotes its PROBLEM lines, not only its last lines.
`novadev sync` says "held in todos/ for N day(s) after it is done" (it said "for N more day(s)").

Also since 2026-12-02 (still 0.18.0): a batch that the default branch has ARCHIVED and that a task
branch added a todo to is a PROBLEM in `novadev sync` there, before and after the default branch is
merged in — until now `novadev worktree merge` landed it, and `novadev sync` on the default branch
stopped on the day the batch was due. `novadev renumber todo` on a task branch refuses a todo that
another place has under the same name, and a todo whose lock is only a file. `novadev doctor` and
the archive's "duplicate name" message name the command: `novadev renumber batch`.

Since 2026-12-03 (still 0.18.0; run `novadev deploy`): what a task branch ADDED is what was not in
`todos/` where the branch left the default branch — never a folder name. So a worktree that added
nothing is no clash after the default branch renumbers a todo, renames a batch or archives a batch it
changed; renumbering it there is refused (merge the default branch in: git moves it). A batch whose
todos only share their folder names with a batch the default branch archived is a PROBLEM, before the
merge and after. `novadev renumber batch` asks the locks as `renumber todo` does, and leaves every
byte of an archived batch of the same name. On a task branch a todo or a batch that another WORKTREE
shows under the same name is not renumbered at all (the owner's decision): renumber it in one
worktree, after the other is merged and removed. `novadev doctor` says a clash with an archived batch
once.

## The system

```
.novadev/
  knowledge/   the project's KNOWLEDGE — one Open Knowledge Format bundle (see Knowledge):
    index.md     the load-first map, derived by `novadev sync`
    log.md       every change to the knowledge, newest day first
    wiki/        project pre-context agents load first (strict page set; the agent creates it)
    memories/    guardrails, gotchas, decisions and guides, written the moment they cost time
    features/    what the software DOES — FEAT-NNNN/ folders: feature.md + derived work.md/tests.md
  todos/       task batches YYYY-MM-DD_N/<todo>/ — briefs: human-authored (.txt/.md + screenshots) or agent-filed prompt.md (chat-initiated);
               a todo in work carries working.md, its lock (see Work in progress);
               a todo's todo.json holds its priority and the todos it waits for (see Priority and order)
  archive/     finished work by year — <year>/todos/<batch>/ and <year>/totest/<task>/<round>/
  postponed/   deferred work with do-when / discard-if triggers
  sparks/      raw unshaped ideas
  totest/      the ACTIVE queue of test rounds, walked by a tester agent (rounds archive once reviewed)
  metrics/     latest.json — the newest snapshot of the project's own numbers (when a metrics command is set)
  skills/      the six canonical playbooks, novadev-*.md (agent-agnostic; managed by deploy)
```

**Archiving has a grace period.** A batch whose todos are all recorded gets an
autogenerated `completed.md` at its root and **stays in `todos/` for three days**
(`archiveGraceDays` in `.novadev/novadev.json`) before moving to
`archive/<year>/todos/`. Recent work stays where you look for it, agents read the
marker and know the batch is finished, and — because the day's batches remain
visible — you never hand-create a `2026-09-01_1` whose name the archive already
claimed. `novadev doctor` catches that collision anyway, and tells you the next free
number.

**Archiving happens on the default branch only.** A move of `todos/<batch>` made on a task
branch conflicts with the same move made on the default branch when the two merge. So
`novadev sync` on any other branch (or a detached HEAD) moves nothing and lists what the
default branch will archive after the merge, and `novadev archive` refuses there. (One move
is made on any branch, when asked for by name: `novadev totest --round <task>` archives the
round a tester closed on that branch — see *A second round before the merge*.) The
default branch is `"defaultBranch"` in `.novadev/novadev.json` when you set it, else the
remote's default (`origin/HEAD`), else the first of `init.defaultBranch`, `main` and
`master` that exists. Outside git, or when none of those exists, archiving works anywhere.

**Records.** When an agent concludes a todo it writes `ai_completed.md`
(what/verification/date) or `ai_failed.md` (deferred/cancelled/merged/blocked +
why) into the todo folder; long-running work carries `ai_progress.md`. One record
per todo, updated in place if status changes. Every record also says where its new
code went, in a `## Placement` section (see *Placement* below).

**Testing.** What the builder's own tests cannot show — the real app end to end, a
browser, a device, a service, what is on the screen — it does not claim, and it does not
test itself either: **a builder never tests its own round.** It files a task in `totest/`
with a stepped `test-plan.md` written for a TESTER (every scenario carrying an explicit
**Expect (pass)** and **Watch for (fail)**, the header naming the setup and the tools to
drive it with), gates the todo with `ai_needstest.md` (`**Built by:**` its actor), and hands
the round over.

The tester is an agent that did not build the work — a fresh session or a sub-agent,
running `/novadev-test`. **Its main work is the tooling**: it builds the harnesses, drivers,
fixtures, fakes and scripts it needs (filed and recorded as their own todo, documented in the
wiki), runs every scenario itself, records each result with evidence (`novadev test-result
write`, `"by"` naming it), then reviews the round and closes the gate on every todo it gated
(`ai_confirmed.md` with **Tested by**, **Tools built for it**, **Escalated to the human**),
filing a follow-up todo for every failure.

**You are asked only for what the tester truly cannot run** — a real device nobody
connected, a login only you hold, a judgement only a person can make — and only the smallest
part of it. The tester writes the ask with `novadev test-result escalate payload.json`
(`{ "taskId", "scenarios": [n,…], "by": <tester>, "ask", "tried" }`) into the round's
`test-results/needs-human.md`; `novadev sync` lists it under **WAITING ON THE HUMAN** until the
scenario has a result — yours (`/novadev-what-to-test` walks it with you), or the tester's once
you gave it what it was missing — or you skip it. A `partial` or `fail` may be asked again once the
plan was revised after it, a `blocked` one (the test could not start) as soon as what stopped it is repaired;
the new result ends that ask, and the first one stays on file.

Tasks are named after the feature (`totest/FEAT-0007-magic-link/`), one per feature,
and `totest/` holds only **open** rounds. A reviewed round archives to
`archive/<year>/totest/<task>/rev<N>-<date>/` with its plan and its evidence intact, and the
feature's `tests.md` lists it with its verdict.

When later work changes that feature, the builder revives the task from its last
archived round and revises the plan: rewriting scenarios whose expectations moved,
deleting ones the change made irrelevant, adding ones for the new behaviour, and
logging what changed under `## Revisions`. That rule exists because a scenario describing
behaviour that no longer exists is worse than no scenario — the tester would run it, hit the
old expectation, and report a failure that is really just a stale plan.

**A second round before the merge.** On a task branch a round its tester closed stays in
`totest/`: `novadev sync` archives on the default branch only. When the builder fixes what
the tester found on that same branch, `novadev totest --round <task>` archives the closed
round right there — into `archive/<year>/totest/<task>/rev<N>-<date>/`, the folder the
default branch would have used, plan and results intact — and opens revision N+1 from its
plan. The fixes go back to a tester and get their own results before the merge; after it the
default branch has both rounds. A round that holds results nobody reviewed is still refused:
its tester closes it first. So is a round the default branch holds closed too: the default
branch archives that one, and the command says to sync there and merge first. And a todo
whose `ai_needstest.md` names a closed round is a problem in `novadev sync` and `novadev
doctor` (so `sync --check`, the worktree gate, fails on the branch): open the new round,
then gate the todo on it.

That gate is **not terminal**: `novadev sync` refuses to archive the batch while it is
open, so a pending test cannot be forgotten. `novadev totest` (and `novadev status`) shows
every open round and who it waits on. A round is reviewed only once every scenario has a
result or was skipped — a missing result, or an ask nobody answered, is never read as a pass.

**Skipping a test.** Sometimes a round is not worth a person's time: the result matters
little, or the backlog of scenarios is too long. Only you decide that. Say so, and the agent
runs `novadev test-result skip payload.json` (`{ "taskId": …, "scenarios": [3, 4] | "rest",
"by": "human:<id>" | "human", "reason": "…" }`): the scenarios are recorded as **skipped**, with
who decided and why, in the round's `test-results/skipped.md`; a verdict you already recorded
is kept (it is never skipped). Once no scenario is left without a verdict, the round is closed
like a review — the plan `reviewed`, verdict `skipped` (or `partly-skipped` when some were
really tested), `skipped:` and `skipped-by:` in its frontmatter, a line under `## Revisions` —
and every todo it gated gets `ai_testskipped.md` in place of `ai_needstest.md`: **not tested by
a human**, never `ai_confirmed.md`, so the todo is `completed`, not `confirmed`. `novadev sync`
archives the round, and the feature's `tests.md` lists it as skipped by the owner. `by` must be a
person: an agent relays the owner's decision, it never makes it — a tester that cannot run a
scenario escalates it, it does not skip it.

**Chat-initiated work.** When the human asks an agent in chat to
implement/fix/change something that no open todo already covers, the agent must
file it as a todo itself, before starting (a matching postponed item or spark
graduates into that todo's brief): create the batch/todo folder, transcribe the
request as a `prompt.md` brief, then conclude
with the normal record — `ai_completed.md`/`ai_failed.md`, or `ai_progress.md` if
still in flight — plus a `## Thinking` section capturing the reasoning and
decisions that would otherwise evaporate with the chat. Nothing project-changing
happens off the books.

**Wiki.** Six mandated pages in `knowledge/wiki/` (overview, stack, architecture,
conventions, workflows, glossary). Their absence is the signal: an agent MUST build
them (loop phase 9) before doing todo work.

**Memories.** The moment work stumbles on something non-obvious that cost time,
the agent writes a memory — a `Guardrail`, `Gotcha`, `Decision` or `Guide` in
`knowledge/memories/`, its one-line `description` saying when it applies and its
`sources` saying where it was learned — and records it. Guardrails that stop future
time-wasting.

**Features + links.** `knowledge/features/` registers every capability as a folder
`FEAT-NNNN-<slug>/` — you write `feature.md` (its `feature-status`, area, tags, the code it
`touches`, and `depends-on`/`supersedes`/`conflicts-with` relations), and `work.md` (every todo,
record and commit that built it) plus `tests.md` (every test round and its
verdict) are generated beside it. Before anything new is designed, the registry is
searched — `novadev features --touching src/auth` answers "what already owns this
code?" — so duplicates and conflicts get caught at proposal time rather than in review.
`novadev features --hubs` lists the features that lean on each hub (see *Placement*).

Records and features are cross-linked, and the graph is maintainable because each
edge has **one authored direction and one derived direction**: the record names
its feature (`**Feature:** FEAT-0007`, `**Commits:** abc1234`), and
`novadev links --fix` regenerates the feature's `work.md` and `tests.md`
from it, and `novadev sync` the registry's `index.md`. Nothing is written twice, so backlinks cannot
rot. All references are **stable IDs, never relative paths** (`FEAT-0007`,
`2026-08-24_1/01-magic-link`) — archiving moves todo folders, and paths would
break where IDs keep resolving. `novadev links` validates the whole graph;
`novadev doctor` includes it.

## The loop

The playbook for the work itself is `.novadev/skills/novadev-work.md`, and it defines
a single loop the agent runs for every round of work:

```
0 ORIENT   load knowledge/index.md, then the wiki, memories and features it maps; the queue —
           a paused or abandoned todo in it is where the session most likely continues
1 INTAKE   any chat request that changes the repo becomes a todo, before work starts
2 PLAN     batch waves + decisions up front; pre-flight new capabilities for duplicates;
           name the unit that will own a change to a hub
3 WORK     take the todo's lock (`novadev work start <batch>/<todo>`), then do it by the project's own
           conventions, writing a waypoint whenever the work moves
4 RECORD   ai_completed / ai_failed / ai_progress, with **Feature:**, **Commits:** and
           a ## Placement section
5 VERIFY   what an agent cannot check → a totest task + the ai_needstest gate
6 REVIEW   the human left results → judge them, close the gate, file follow-ups
7 REGISTER feature status, progress, touches — recorded with `novadev knowledge log`
8 REMEMBER memories for what cost real time — recorded; postponed for what is blocked
9 DOCUMENT the wiki, if reality moved — recorded
10 CLOSE   `novadev sync`, then `novadev work stop` — or `/novadev-pause` when work remains
```

`novadev sync` is the close-out and the engine: it runs the project's metrics command
(when one is set), regenerates every derived file, archives finished batches and reviewed
test rounds, validates the tree, the link graph and the knowledge bundle, and prints two
lists — **NEXT ACTIONS** (the agent's), **WAITING ON A TESTER** (open test rounds) and
**WAITING ON THE HUMAN**. The agent works its list and re-runs until it reports clean:

```
$ novadev sync
derived: regenerated 3 file(s)

NEXT ACTIONS — you (1):
  → 2026-11-24_1/02-export has no record yet — do the work, then record it

WAITING ON THE HUMAN (1):
  ⧗ totest/FEAT-0002-export scenario 4 — the tester (claude-code/claude-opus-5-5) cannot run it
    itself and asks you: Open the export on a real iPad — `/novadev-what-to-test` walks it with you

WAITING ON A TESTER — an agent that did not build it runs `/novadev-test` (1):
  ◎ totest/FEAT-0001-login — every scenario has a result for 2026-11-24_1/01-login: review
    the round, close the gate, file follow-ups
```

**You write todo briefs, and answer the rare ask a tester cannot do without you. That is
the whole job.** No command to remember, no skill to pick, no archive step to run — if
something needs doing and an agent can do it, `sync` says so and the agent does it.

## Priority and order — what to take first

Every todo has a **priority**: `urgent`, `high`, `normal` (the default) or `later`. It is kept
in the todo folder, in `todo.json`, written by novadev and never by hand:

```json
{
  "priority": "urgent",
  "history": [
    { "at": "2026-11-12T15:02:11+01:00", "by": "human:filipp", "change": "priority",
      "from": "normal", "to": "urgent", "reason": "Board on IRR-260: nobody can log in." }
  ]
}
```

A todo without the file is `normal`: every todo filed before priorities existed reads so, and
nothing has to be migrated.

- **When filing**, a part of the `file-todo` payload may carry `"priority"`; the payload's
  `"by"` names the person who asked (`human:<id>`, or `human` for git's `user.name`).
  `/novadev-file-a-todo` names a priority only when the person signalled one ("urgent",
  "whenever there is time"): it never invents one.
- **Later**, `novadev todo priority <ref> <urgent|high|normal|later>` changes it. This is a
  person's decision, so the command needs the person: `--by human:<id>`, or a payload file
  `{ "by": "human:<id>", "reason": "their words" }`. Who decided, when, from which level to
  which, and why are appended to `history`; `novadev todo show` gives it back. A finished
  todo takes no priority.
- **The lead may decide it too.** `"lead"` in `.novadev/novadev.json` names the project's
  lead — one actor (`"lead": "paperclip/minifil"`) or a list. It works with team mode on or
  off: `"team": true` says a lead approves and merges, `"lead"` says who that is. The lead
  runs the same command with its own actor as `by`, and a `reason` is then required; the
  history entry carries `"as": "lead"`. An agent as `by` is refused unless it is the lead; a
  project that names no lead keeps the decision with people. novadev does not check who is
  calling — an actor is what the caller says — so the rule holds through the record, and
  the record is listed:

```sh
novadev todo priority 2026-10-02_1/01 urgent --by human:filipp
novadev todo priority login later reason.json      # { "by": "human", "reason": "After the release." }
novadev todo priority login urgent lead.json       # { "by": "paperclip/minifil", "reason": "Three customers cannot log in." }
novadev todo priority --changed-since 2026-11-12   # every change since that day (or a timestamp with an offset)
novadev todo priority --changed-since 2026-11-12 --by-agent --json
```

`--changed-since` reads the histories of the open and the archived todos and lists every
change of priority from that moment on, oldest first — and every todo filed with a priority
(`"change": "filed"`). It is what a lead's morning digest to the owner is built from: each
entry says who (`by`), whether that is a person or an agent (`byKind`), when and why.

```json
{
  "since": "2026-11-12T00:00:00+01:00",
  "byAgents": 1,
  "changes": [
    { "ref": "2026-10-02_1/01-login", "archived": false, "change": "priority",
      "from": "normal", "to": "urgent", "by": "paperclip/minifil", "byKind": "agent", "as": "lead",
      "at": "2026-11-12T06:30:00+01:00", "reason": "Three customers cannot log in.", "title": "Magic link" }
  ]
}
```

**Every queue is ordered by priority, then by filing order** (batch, then todo number):
`novadev todo list`, `novadev status` and `status --json` (a batch with an urgent todo left to
do comes first, and inside a batch the higher priority comes first), and the todos in sync's
NEXT ACTIONS. A priority other than `normal` is named beside the state; `--json` carries
`priority` on every todo.

```
$ novadev todo list
2026-10-02_1/01-login  (open, urgent)  Magic link
2026-10-01_1/02-export  (open)  PDF export
2026-10-01_1/01-dark-mode  (open, later)  Dark mode
```

A `todo.json` novadev cannot read (a merge conflict, a level that is none of the four) is a
problem `novadev sync` and `novadev doctor` name; until it is fixed the todo reads as
`normal`.

### "Do after" links — a todo that waits for another

A todo can name the todos it **waits for**. The links are kept in the same `todo.json`, as
full refs, so they still resolve after a batch is archived:

```json
{
  "after": ["2026-10-01_1/01-schema"],
  "history": [
    { "at": "2026-11-12T15:10:40+01:00", "by": "claude-code/claude-opus-5-5", "change": "after",
      "from": [], "to": ["2026-10-01_1/01-schema"] }
  ]
}
```

```sh
novadev todo after 2026-10-01_1/02 2026-10-01_1/01   # 02 waits for 01 (adds a link); refs as `novadev todo` takes them
novadev todo after api --clear                       # remove its links; `--clear <ref>…` replaces them
novadev todo after api                               # show them: after, waitsFor, ready
```

`--by <actor>` records who set them. When filing, a part's `"after"` lists what it waits for:
refs of existing todos, or the `slug` of another part of the same payload. A link to itself,
to a todo that does not exist, or one that would close a cycle is refused, and so are links on
a finished todo.

**A dependency is satisfied when it is completed** (`completed` or `confirmed`). In team mode
that means approved and merged. An archived completed todo is satisfied. A todo is **ready**
when it can be started and nothing it waits for is unsatisfied.

- **`novadev work start` refuses a todo that still waits**, and names what it waits for. A
  start that covers several todos — a whole batch, or `--todo 01 --todo 02` — judges each todo
  it covers that is still to be worked. A dependency inside the same start is fine: one holder
  works them, in the order the links give. A dependency outside it must be completed. The way
  to start early is to remove the link, which is recorded.
- **The lists say it.** Once any open todo has a link, `novadev todo list` and `novadev status`
  print `ready` or `waits for …` beside each open todo; their JSON (and `todo show`) carries
  `after`, `waitsFor` (each with its state) and `ready` for every todo. In sync's NEXT ACTIONS
  a todo that waits says "do that first" in place of "do the work".
- **sync and doctor check the links** of the todos that are not finished. A link to a todo that
  does not exist, and todos that wait for each other in a cycle, are PROBLEMS: nothing in
  them can ever start. A link to a todo that did not land (`ai_failed.md`: cancelled,
  deferred) is a NEXT ACTION (a note in doctor): somebody decides whether the link goes.

```
$ novadev todo list
2026-10-02_1/01-docs  (open, high, waits for 2026-10-01_1/02-api)  The docs
2026-10-01_1/01-schema  (open, ready)  The schema
2026-10-01_1/02-api  (open, waits for 01-schema)  The API
```

(The `high` todo is listed first and still waits: priority orders the list, the links say what
can be started.)

### Recipients — a todo addressed to someone

A todo can name its **recipient**: the one it is addressed to. Only the recipient works it. A
todo without one is anyone's, as every todo was before recipients existed. It is how one team
leaves work, a note or a remark for another — a company's agents for the session that keeps
their tools, a developer for the person who owns the accounts — in the same queue, without
anybody else taking it by mistake.

A recipient is one of two things:

- **a team** — `hq`, `paperclip`: every actor of that producer. A session that starts work as
  `--agent hq/claude-opus-5-5` answers to `hq`; nothing has to list the members.
- **one actor** — `paperclip/tester` for an agent, `human:filipp` for a person.

A team's name is kept in lower case (`HQ` is `hq`), and matching ignores case. The words for
nobody in particular (`anyone`, `all`, `none` …) and the bare `human` and `process` are not names.

It is kept in the todo's `todo.json`, written by novadev and never by hand:

```json
{
  "recipient": "hq",
  "history": [
    { "at": "2026-11-24T12:10:00+01:00", "by": "paperclip/minifil", "change": "filed",
      "to": { "recipient": "hq" } }
  ]
}
```

- **When filing**, a part of the `file-todo` payload may carry `"recipient"`; a `"recipient"`
  beside `"parts"` addresses every part that names none. Anyone may address a todo; the payload's
  `"by"` says who filed it.
- **Later**, `novadev todo recipient <ref> <recipient>` addresses or re-addresses it, and
  `--clear` makes it anyone's again. A change names who made it — `--by <actor>`, or a payload
  file `{ "by", "reason" }` — and who, when, from whom to whom and why are appended to `history`.
  A finished todo takes no recipient. Not refused behind a lock.

```sh
novadev todo recipient 2026-10-01_1/02 hq --by paperclip/minifil
novadev todo recipient dev-env paperclip/tester why.json   # { "by": "hq/claude-opus-5-5", "reason": "It is a test account, not the tool." }
novadev todo recipient dev-env --clear --by human:filipp   # anyone's again
novadev todo recipient dev-env                             # show it: recipient, addressedBy, addressedAt
novadev todo list --for hq                                 # the todos addressed to hq
novadev todo list --for paperclip/dev,anyone --state open  # what paperclip/dev may take: its own, its team's, and the ones with no recipient
novadev todo list --for paperclip,anyone --state open      # a lead's view: the team's, each of its actors', and the ones with no recipient
```

- **`novadev work start` refuses anybody but the recipient**, and says whose the todo is. Who
  starts is the `--agent` actor: it answers to the recipient when it is that actor, or an actor
  of that team. A start that names nobody is refused on an addressed todo. A person
  (`human:<id>`) is never refused. A start that covers several todos — a whole batch, or
  `--todo 01 --todo 02` — judges each todo it covers that is still to be worked, so a whole
  batch cannot be taken while it holds somebody else's open todo: start yours by name. The way
  for somebody else to take an addressed todo is to re-address it first, which is recorded.
- **The lists say it.** `novadev todo list` and `novadev status` print `for <recipient>` beside
  an addressed todo that is not finished; their JSON (and `todo show`) carries `recipient` on
  every todo (`null`: anyone), and `status --json` counts in `addressed` the addressed todos
  still to be worked, per recipient. `novadev todo list --for <who>[,<who>…]` keeps the todos
  addressed to `<who>`, to the team `<who>` is an actor of, or — when `<who>` is a team — to one
  of its actors: `--for paperclip/dev` is what that agent may take, `--for paperclip` is all that
  is addressed to the team or to anyone in it; the word `anyone` stands for
  the todos with no recipient.
- **sync lists them apart.** An addressed todo that is still to be worked is not one of sync's
  NEXT ACTIONS — those are for whoever runs sync. It is listed under ADDRESSED TO A RECIPIENT,
  and a tree whose only open work is addressed comes back clean. The exception is an addressed
  todo a lock in this worktree holds: whoever works it here finds it in NEXT ACTIONS, marked
  `(for <recipient>, in work here)`, until it is recorded.

```
$ novadev todo list
2026-10-01_1/01-dark-mode  (open)  Dark mode
2026-10-01_1/02-dev-env  (open, for hq)  The dev tool gives only one login
```

**A project may name its recipients**, with what belongs to each — `"recipients"` in
`.novadev/novadev.json`, read from the main checkout:

```json
{ "recipients": {
    "hq": "The headquarters session: the tools, the machines, the company's rules.",
    "paperclip": "The company's agents: the product's code."
} }
```

(A plain list of names, `["hq", "paperclip"]`, works too.) With the setting, a todo can be
addressed only to a name it lists, or to an actor of a team it lists: a filing to a name
nobody answers to is refused, with the list, instead of waiting forever. `novadev file-todo
plan` and `novadev todo recipient <ref>` answer the list (`recipients`), so whoever files sees
who can be addressed and what belongs to whom. Without the setting any well-formed name is
accepted. A setting novadev cannot read is a PROBLEM in `sync` and `doctor`; a todo still to
be worked that is addressed to a name the setting no longer lists is a NEXT ACTION — nobody
will pick it up until it is re-addressed. A `todo.json` that cannot be read at all and names a
recipient (a merge conflict after two re-addressings) is a PROBLEM too, and until it is fixed
nobody can start that todo: whose it is cannot be told.

novadev does not check who is calling — an actor is what the caller says — so the rule holds
through the record: the lock says who took an addressed todo, and its history says who
addressed it.

## Work in progress — the lock, waypoints and pauses

Is a work cycle on? Which todo, who is on it, where did they get to — and if the session
died, or you said "pause" last night, where exactly does the next one pick up? novadev
answers that from one file: **a todo in work carries `todos/<batch>/<todo>/working.md`, its
lock.** An agent writes it when it starts on the todo, adds a waypoint as the work moves,
and either releases it when the work is over or pauses it. Like everything in `.novadev/`
it is tracked, so a pause is development history, and a session on another machine finds it
where it was left.

**The unit of work is the todo**: one todo, one owner, one lock. A batch only groups todos
(what was asked in one conversation); it is *in work* while any todo of it is locked. The
lock lives in the todo's own folder, so two developers on two todos of one batch never write
the same file, on any branch, and their branches merge without meeting.

```sh
novadev work start 2026-10-24_1/02-dark-mode --agent claude-code/claude-opus-5-5   # take the todo's lock, or resume it
novadev work waypoint 2026-10-24_1/02 waypoint.json   # { phase?, note }: where the work is now
novadev work pause 2026-10-24_1/02 pause.json         # { phase?, stopped, next, done?, resume?, open? }
novadev work stop 2026-10-24_1/02                     # the work on it is over: release it
```

A todo is named as `novadev todo` names one: `<batch>/<todo folder>`, `<batch>/<number>`
(`2026-10-24_1/02`), `<batch>/<slug>`, or a word only one open todo has.
`novadev work start <batch> --todo 02` is the same lock in the spelling of 0.17.0. On
`waypoint`, `pause`, `stop` and `claim` the batch's name alone means *the lock(s) this
worktree carries in that batch*, so a session that started one todo may go on naming the
batch. With several todos locked there, a waypoint and a claim need the todo (in the command,
or `todo` in the payload), a pause writes its record into every lock still working, and a
stop releases them all.

**The whole batch.** One developer who takes all of a batch runs
`novadev work start <batch>` with no todo named. That lock is one file at the batch's root,
`todos/<batch>/working.md` — one round, one trail of waypoints that moves from todo to todo,
one pause record — and everything below works on it by the batch's name
(`novadev work waypoint <batch> …`, with `todo` in the payload saying where the round is). It
holds every todo of the batch, so it and a todo's lock never coexist: while one todo of a
batch is locked anywhere, the whole batch cannot be taken, and the other way round. When the
worktree already carries locks in the batch, `work start <batch>` resumes those instead.

The file is flat frontmatter novadev reads — the state (`working` or `paused`), the holder
(the agent as an OKF actor, the host, the process, the session), when it was taken, the
last heartbeat, the todo and loop phase of the last waypoint — and a markdown trail a
person reads, **newest first**, so the top section is where the work resumes. A todo's lock
(here `todos/2026-10-24_1/02-dark-mode/working.md`):

```markdown
---
state: paused
agent: claude-code/claude-opus-5-5
host: fil-desktop
pid: 3702151
session: b424d984-bff7-4b80-9486-e4da99d5edd5
started: 2026-10-24T18:02:11+02:00
updated: 2026-10-24T22:49:30+02:00
todo: 02-dark-mode
phase: 3
---

# Working — 2026-10-24_1/02-dark-mode

## PAUSED — waypoint 4 — 2026-10-24 22:49 · 02-dark-mode · phase 3 WORK

**By:** claude-code/claude-opus-5-5 on fil-desktop

**Tree at the pause:** branch `master`, HEAD `e19b61a` — 2 uncommitted path(s):
- ` M` src/theme.ts
- `??` src/toggle.ts

### Stopped at

In `src/theme.ts`, `applyTheme()` reads the tokens; the toggle in `Header.tsx` is wired but
the body class never flips. `bun test` is green except `theme.test.ts` (2 failures: the toggle).

### Next

1. Check whether `useTheme` is called outside the provider — that is the likely cause.
2. Finish `ai_progress.md` for 02-dark-mode, then `novadev sync`.

### Done

The tokens: commit abc1234. Test task FEAT-0003-theme revised (rev 2).

### To resume

`bun install && bun dev`; the theme page is /settings.

### The todo at the pause

- · 02-dark-mode — open

## Waypoint 3 — 2026-10-24 20:10 · 02-dark-mode · phase 3 WORK

Tokens in src/theme.ts done; wiring the toggle next.
```

**Start** takes the lock and answers in JSON: the lock's file (`path`), the batch's todos
and their states, and, when the lock already existed, its last waypoint. A lock that is
paused, or whose holder is gone, is RESUMED — the same session (the same session id, or the
same process on the same host) simply refreshes it. A lock held by a *live* session is
refused, naming the holder; `--take` takes it over when you know that session is gone. Several
todos in one command (`--todo 01 --todo 02`) get a lock each, all or none. A finished batch
(`completed.md`) is refused: a new request gets a new batch. `--agent` is the agent's OKF
actor (`human` means the person git knows); without it the lock says `agent/unknown`.

**Liveness.** On the holder's own host the process decides, when the lock names one: alive
means working, gone means abandoned. Elsewhere the heartbeat decides: a `working` lock
with no waypoint for two hours reads as abandoned. Claude Code names its process and its
session in the shell (`CLAUDE_PID`, `CLAUDE_CODE_SESSION_ID`), so an agent there is
identified without doing anything; otherwise the harness is the grandparent of the
`novadev` process, and another harness may pass `--session <id>`.

**Waypoint** adds an entry — the todo, the loop phase, a few lines on what is done and
what is next — and refreshes the heartbeat. The playbook asks for one whenever the work
moves: each todo picked up, each phase entered, each commit. **Pause** is the command half
of `/novadev-pause`: it writes the exhaustive stop — `stopped` (exactly where), `next` (the
steps, in order), `done`, `resume`, `open` — and adds what it can see on its own: the
branch, the last commit, every uncommitted path, and each todo's state at that moment, so
the resumer can tell what moved in between (a todo's lock lists its own todo; a lock on the
whole batch, every todo of it). **Stop** removes the file; it says which todos
are not recorded as finished, because a stop drops the resume point and a pause keeps it.
Payloads are JSON files, never shell arguments, like every other novadev payload.

**A lock is a gate.** While a batch carries one — on any of its todos, or on the whole
batch — it is in work: `novadev sync` never marks it complete, nothing archives it
(`novadev archive <batch>` says so), and `/novadev-file-a-todo` never files into it — a batch
somebody is working is not where a phone's bug report lands. So the playbook's rule is firm:
never end a session on a lock without a `novadev work stop` (the work on it is over) or a
`/novadev-pause` (work remains).

**What you see.** `novadev status` begins with it, one line per lock, and then says per todo
who holds it:

```
in work — 2 todo(s)
  ● 2026-10-24_1/02-dark-mode — WORKING: claude-code/claude-opus-5-5 on fil-desktop (process 3702151, alive), last waypoint 5 min ago — at phase 3 WORK: "Tokens in src/theme.ts done; wiring the toggle next."
  ‖ 2026-10-24_1/03-export — PAUSED 2026-10-23 22:49 by claude-code/claude-opus-5-5 — at phase 4 RECORD: "The CSV writer is done and tested; ai_completed.md needs its Verification section."
  → a paused todo resumes with `/novadev-work`; it reads the PAUSED section of its working.md first

todos — 1 open batch(es)
  2026-10-24_1  [in work]
    ✓ 01-fix-login  (completed)
    · 02-dark-mode  (open) — in work: claude-code/claude-opus-5-5, phase 3 WORK
    … 03-export  (progress) — paused 2026-10-23 22:49 by claude-code/claude-opus-5-5, phase 4 RECORD
```

A lock on a whole batch is one line named after the batch (`● 2026-10-24_1 — WORKING: … — at
02-dark-mode · phase 3 WORK: "…"`, counted as `1 batch(es)`), and the batch's mark
(`[in work]`, `[paused]`) stands for all its todos. A todo held in another worktree says
where (`— in work: … in /wt/irr-12 (branch irr-12)`). `novadev todo list` ends each held
todo's line the same way, and as data every todo carries its `holder` — in
`novadev status --json` (`batches[].todos[].holder`, beside `inWork`, one entry per lock with
its `ref` and `unit`) and in `novadev todo list --json` / `todo show`: the lock, its state,
whether its session is live, the agent, the worktree and branch when it is elsewhere, the
phase and the first line of the newest waypoint. `null` means nobody holds it.

A third kind is `✗ … — ABANDONED`: the process is gone, or there has been no waypoint for
two hours. `novadev sync` prints the same block, lists a paused lock under WAITING ON THE
HUMAN (you stopped it; you say when it goes on) and an abandoned one under NEXT ACTIONS
(resume it, or release it). A lock novadev cannot read — a merge conflict, a broken header
— is a problem for `sync`, `sync --check` and `doctor`; `novadev work stop` removes it
anyway, because releasing it is what you asked for. `doctor` also notes a batch's lock whose
last waypoint names a todo the batch does not have, and a todo that two locks hold (its own
and the batch's, after a merge).

## Parallel work — branches, worktrees and sub-repos

novadev also works when several agents work at once, each on its own branch in its own git
worktree, and when one project is a super-repo whose sub-repos are independent repositories
nested inside it (`repos/*`, git-ignored by the super-repo). Every part of this is off until
a project uses it.

### Sub-repos: `repo@hash` and `**Repos:**`

A todo that changes several repositories names each commit in the repository it belongs to.
List the sub-repos in `.novadev/novadev.json`:

```json
"subrepos": ["repos/*", "vendor/engine"]
```

Each entry is a folder relative to the project root; one ending in `/*` stands for every folder
in it that is a git repository of its own. A sub-repo is named by its folder (`repos/irrippr`
→ `irrippr`). A record then writes:

```markdown
**Commits:** 4f2a9c1, irrippr@abc1234, irrisketch_locales@9e8d7c6
**Repos:** irrippr, irrisketch_locales
```

A bare hash is a commit of the project's own repository, as always; `irrippr@abc1234` is
asked of `repos/irrippr`. `novadev links` (and `sync`) say when a commit is not in the
history of the repository it names, when a name is not a sub-repo, and when a bare hash
really belongs to a sub-repo ("write it as irrippr@abc1234"). Each feature's `work.md` lists
the commits as written and the repos a todo changed. The placement check asks the sub-repo
which files its commit changed, so a hub inside it (`"hubs": ["repos/irrippr/src/big.js"]`)
works like any other. Two sub-repos with one name are a problem: a record could not tell them
apart.

**A project that moved repositories** — several repositories joined into one, or a history that
was not carried over — has records whose commits live in the old place, and sync would list every
one of them ("is not in this repository's history") for ever. Two settings say what is true now:

```json
"subrepos": [],
"commitsSince": "2026-11-18"
```

- `"commitsSince"` is the day from which the records' commits are in this repository. A record
  dated before it (its `**Date:**`, else its batch's day) is not asked for its commits, nor for
  its `**Repos:**` names; each feature's `work.md` still lists them as written. A record of that
  day or later is asked as always, so a commit that is really missing is still named.
- `"subrepos": []` — an empty list, not a missing setting — says the project has no sub-repos:
  a record's `**Repos:**` line is then free text (which folders the todo touched) and is not
  judged. A project that never set `"subrepos"` is still told when a record names one.

Both are off until set; a `"commitsSince"` that is no day is a problem `sync` and `doctor` name.

### Locks every worktree sees, and claims: one owner per file

A lock is a file on the branch it was taken on, so a worktree on another branch cannot see
it. Every `novadev work` command therefore also writes a small entry into the folder all
worktrees of a repository share: `<git common dir>/novadev/locks/<batch>.<todo>.json` for a
todo's lock, `locks/<batch>.json` for a lock on the whole batch. The entry records where the
work is (the worktree and its branch), who holds it, its state, its last waypoint (the todo,
the phase, the first line of the note) and its claims. That folder is inside `.git`, so the
entry is never committed. `working.md` stays exactly as it was: its trail and its pause
record travel with the branch.

- `novadev work start` refuses a todo that is in work in another worktree, and a batch any
  todo of which is. It says where, and that you resume a paused lock in the worktree where its
  pause record is; `--take` moves it here anyway. A lock elsewhere whose session is gone is
  taken over, as it would be here, and the answer says where it came from. An entry whose
  worktree no longer exists is dropped. After a takeover, the old holder's lock is stale: its
  waypoints, pauses and claims are refused (it can only `stop`), and a `stop --take` there
  never removes the new holder's entry.
- `novadev status` lists the repository's worktrees (when there is more than one) with each
  one's branch and the locks held there; `status --json` has them as `worktrees`.
  `novadev sync` prints work in other worktrees in its *in work* block (`◦ …`, with the
  first line of its newest waypoint) as information only.
- A batch with a lock in another worktree is not complete here: it is not archived,
  `file-todo` does not file into it, and `todo addendum/edit/cancel` wait while a live
  session holds that todo.

**Two todos of one batch** are held side by side, each by its own lock in its own folder:
another worktree may start a different todo of the same batch at any time, and the two
branches merge without a conflict even when both are paused — each pause record lands in its
todo's folder, and `novadev status` on the default branch shows both. Two locks of one batch
collide only when they hold the same todo, or one of them is on the whole batch; the refusal
names the lock and where it is. `work stop <batch>/<todo>` releases that todo and says
whether it is recorded as finished; `todo addendum/edit/cancel` wait only for a live lock on
that todo.

**Locks written by 0.17.0 and earlier keep working, with no migration.** A lock on a whole
batch is the same file and the same registry entry as today's. 0.17.0 locked *part* of a
batch (`work start <batch> --todo`) with one batch-root lock that carried a `covers:` line
and a registry entry `locks/<batch>@<worktree hash>.json`: such a lock is still read
(`● 2026-11-10_3 (todos 01-a) — WORKING …`), resumed (`work start <batch>`, or naming a todo
it covers), given waypoints and claims, paused and stopped as before, and it still collides
with a lock on a todo it covers. novadev makes no new one: a todo it does not cover gets its
own lock beside it. Two such parts of one batch share that one file, so
`novadev worktree merge` refuses the second paused part with the reason; stop it (its todos
recorded), commit, then merge.

**Claims.** A todo in work claims the paths it will change: the `touches:` of every feature
a `**Feature:**` line in ITS files names (a lock on a whole batch: in every todo's), plus the
paths given with `novadev work start <batch>/<todo> --claim <path>` (repeatable) or later with
`novadev work claim <batch>/<todo> <path>…`. A claim may name a sub-repo's path as
`irrippr:ps/layouting/`. `work start` and `work claim` refuse a claim that overlaps (the same
path, or one inside the other) a claim of a lock in another worktree, and they name
that todo (or batch), its worktree and its branch. `--allow-overlap` is for when the lead
decided the two may share. The lock's frontmatter keeps the claims (`claims: src/auth, docs`),
and the answer says where each came from. A lock that claims nothing is told that no overlap
was checked. A claim is judged once, when it is added: resuming a lock (`work start` on a paused
or abandoned one) does not judge again the claims it already holds, so `work claim` and
`work start` never disagree about them.

Inside a worktree `novadev worktree create` made, a lock claims **that worktree's claims**
plus `--claim`, never the folders of its features' `touches:` (`claimsFrom.worktree` in the
answer): the worktree's claims were checked when they were given, and a feature's folder would
collide with every neighbour working another file in it. The paths `--claim` and `work claim`
add there are added to the worktree's claims too, so `novadev worktree gate` accepts the files
under them even after the lock is released.

### Claims as notices, and protected paths

A claim is a lock taken in advance: it stops two people before either has written a line.
A project that would rather catch conflicts where they happen — at the merge, with its
checks — sets, in the main checkout's `novadev.json`:

```json
"claims": "notice",
"protectedPaths": ["src/format/", "irrippr:ps/hydraulics/**"]
```

| Key | Default | Means |
|---|---|---|
| `claims` | `"lock"` | `"lock"`: one owner per file, an overlap is refused (every version before 0.18.0). `"notice"`: an overlap is said, not refused |
| `protectedPaths` | `[]` | with `"notice"`: paths or globs (`*`, `**` crosses folders, `?`; a pattern with no folder, `*.sql`, means that name in any folder; `<sub-repo>:<path>` for a sub-repo) where a claim stays a one-owner lock. `{a,b}`, `[abc]` and `!` are refused: one entry per alternative |

With `"claims": "notice"`:

- `work start`, `work claim`, `worktree create` and `worktree claim` go on when a claim
  overlaps someone else's, and say who (`shared` in the answer; a `shared (a notice, not a
  lock)` line). Both sides and the lead see it: `worktree list` (`shares`), `status` (*shared
  claims*) and `status --json` (`sharedClaims`) name every path two worktrees both claim.
- Under a protected path nothing changes: the overlap is refused, and `--allow-overlap`, on
  the lead's decision, still passes. Two claims on a folder ABOVE a protected path share that
  path too, and are refused.
- The gate no longer fails on a file changed outside the claims. It fails on a changed file
  under a protected path that the worktree does not hold (claim it first), and it LISTS the
  files shared with other open worktrees — changed there too, or under their claims — as a
  notice. The merge request carries the same list.

Both settings are read from the main checkout, so a task branch cannot loosen the rule for
itself — as are `"wipLimit"`, `"owners"` and `"lead"`. Without `"claims": "notice"` nothing changes by upgrading, whatever `protectedPaths`
says. Turn it on together with the merge queue below: the checks on the merged result are
what replaces the lock.

### The work-in-progress limit, and the express lane

Work that is started and not finished goes stale. A project can cap it:

```json
"wipLimit": 2,
"wipCountsPaused": true
```

| Key | Default | Means |
|---|---|---|
| `wipLimit` | off | how many unfinished todos one holder may have in work at once (0 or absent: no limit) |
| `wipCountsPaused` | `true` | a paused todo takes a slot too; `false`: only the ones being worked |
| `wipExempt` | `[]` | holders the limit does not hold: an actor, or everything under `<name>/` (`["hq"]` = `hq` and every `hq/…`); they start as many todos as they need, and an urgent start of theirs pauses nothing of theirs |

A **holder** is the actor a lock records (`novadev work start … --agent <actor>`), so every
developer or agent needs its own actor id for the limit to mean anything; with a limit set, a
start that does not say who it is (`--agent`) is refused. A todo takes a slot while a lock holds it and it is not finished; a lock
on a whole batch holds every unfinished todo of that batch. `work start` on one more is
refused — `Work-in-progress limit: … holds 2 of 2 todo(s)` — naming what the holder has and
how to free a slot: finish one and hand it to review (its record, then `work stop`), or stop
one that will not be continued. Resuming what you hold is never one more. `status` shows each
holder's count against the limit (*work in progress*), `status --json` has it as `wip`
(with or without a limit).

**The express lane.** An **urgent** todo (*Priority and order*; a person's decision, or the
lead's) does not wait behind normal work, and it skips no check:

- It is exempt from the limit: it is never refused, and it takes no slot. When its holder is
  at the limit, `work start` first **pauses** every todo that holder is working on in this
  worktree — the ordinary pause, with a record that says it was paused for the urgent todo and
  how to resume — so nothing stays locked without a resume point. The answer lists them
  (`expressLane.paused`); a todo the holder is working on in ANOTHER worktree cannot be paused
  from here and is named (`expressLane.stillInWorkElsewhere`): pause it there.
- Its worktree goes to the head of the merge queue, behind other express entries:
  `worktree queue add` sees the urgent todo by itself (`--express` is the lead's hand-set
  form).
- The gate, the review and the queue's checks on the merged result all still run. A bad urgent
  branch is refused like any other.

`status` lists an urgent todo first and names who was paused for it.

### Merging parallel branches: `.gitattributes` and `sync --after-merge`

Two branches that both record knowledge, or both regenerate a derived file, would conflict on
every merge. `novadev deploy` writes a managed block into the project's `.gitattributes`:

```
# novadev:begin — managed by `novadev deploy`: how novadev's own files merge (see the README, "Parallel work")
.novadev/knowledge/**/*.md merge=novadev-concept
.novadev/knowledge/log.md merge=union
.novadev/knowledge/**/index.md merge=novadev-derived
.novadev/knowledge/features/*/work.md merge=novadev-derived
.novadev/knowledge/features/*/tests.md merge=novadev-derived
.novadev/todos/*/completed.md merge=novadev-derived
.novadev/metrics/latest.json merge=novadev-derived
# novadev:end
```

The knowledge log only ever gains entries, so a union keeps both sides'. Every derived file
merges with the `novadev-derived` driver, which keeps this side's copy, because the next sync
rewrites it anyway.

Every concept of the bundle (a wiki page, a memory, a feature, a page of a folder you added)
merges with the `novadev-concept` driver. Two branches that both recorded a change to one
concept both changed its stamps, so git's text merge would stop on those lines even when the
two changes sit in different parts of the body. The driver settles only the stamps both sides
changed, and only in the form `novadev knowledge log` writes them:

- `generated`: the event with the later `at`;
- `verified`: every actor's newest event, from both sides;
- `stale_after`: the later date. When one side removed it, it stays removed only if that side
  deprecated the concept.

Everything else in the file goes through git's own three-way text merge (`git merge-file`), so
a real conflict in the body or in the rest of the header still stops the merge, with the usual
markers. The log keeps both sides' entries, so every merged stamp still has its entry. The
lines in the block are ordered on purpose: in `.gitattributes` a later line wins, so the log
and the derived files keep their own rules.

Deploy defines both drivers in the clone's git config: `merge.novadev-derived.driver true`,
and `merge.novadev-concept.driver`, which runs `novadev merge-concept %O %A %B %L %S %X %Y`.
When `novadev` is not on the PATH of the process that merges, or is older than this driver
(the command asks `novadev merge-concept --check` first), it falls back to `git merge-file`,
so a conflict shows its markers and is never settled as "ours" in silence.
The config lives in the common git dir, so every worktree of the clone has it. Deploy also
writes the block into the clone's own `<common git dir>/info/attributes`: git reads merge
attributes from the checkout being merged *into*, so a branch made before a rule came would
merge without it until it had merged once. Every worktree reads that file, whatever its branch.
It ranks above `.gitattributes`, so the whole block goes there, in its order. A fresh clone
gets the rules from git but not the drivers nor that copy, so `novadev sync` asks you to run
`novadev deploy` there. It asks the same when the block is an older novadev's. Lines outside
the block are your own and are kept, in both files.

After a merge, run:

```sh
novadev sync --after-merge
```

It refuses while the merge is still in progress, and when `.novadev/` holds uncommitted
changes. Otherwise it repairs the knowledge log: a union can leave one day in two sections,
so it joins them and orders the days newest first, keeping each entry once. Then it runs a
normal sync and **commits what that changed in `.novadev/`** ("novadev sync after merge — N
file(s) …"). It commits nothing else, whatever else the index holds. This is the only commit
novadev makes on its own, and the person merging asked for it.

### Numbers in parallel worktrees, and `novadev renumber`

A feature's id (`FEAT-NNNN`), a batch's name (`YYYY-MM-DD_N`) and a todo's number in its batch
(`NN-<slug>`) are each "one past the highest". Until 2026-12-01 that meant the highest in the
checkout that asked. Parallel worktrees cannot see each other's checkout, so three of them each
made `FEAT-0001`, and two each made batch `2026-11-29_1` with a todo `01`. Git merges such
branches without a conflict, because the folders differ by slug. What is left is two features
with one id, or one batch folder in which `<batch>/01` names two todos.

**A new number looks at the whole clone.** `novadev features --new`, `novadev new` and
`novadev file-todo` take one past the highest number in this checkout, in the checkout of every
other worktree of the clone (a folder nobody committed yet counts), and on every local branch no
worktree has checked out. Outside git, and in a clone with one checkout, nothing changes. novadev
cannot see another clone, nor a branch that exists only on a remote: for those, `novadev sync`
is the net.

**`novadev sync` and `novadev doctor` say when a number is held twice:**

| What | Where it is said | What it is |
|---|---|---|
| two todos of one open batch carry one number | the checkout that made one of them; the default branch when both are there already | a NEXT ACTION: `<batch>/01` names both |
| a feature id, a batch name or a todo number of this branch is something else on the default branch | the task branch | a **PROBLEM**: `sync --check` and the worktree gate fail, before the merge |
| the same against a sibling worktree or a local branch | both of them | a NEXT ACTION: one of the two renumbers |
| a batch the default branch has ARCHIVED holds a todo this branch added | the task branch | a **PROBLEM**: a batch does not come back from the archive, so the merge would leave one name with two batches |

A number that was already there when the branch left the default branch is never a clash: one
side renamed a folder. Nor is a folder that was there under the very same name: the task branch
did not make it, and if the default branch renumbered, renamed or archived it since, the merge
moves it here too (a worktree that only still carries it is told nothing). On the default branch
itself nothing is said about the others — the cure is the task branch's.
Merging the default branch into the task branch does not hide a clash: with both owners in one
checkout it is still a PROBLEM, so `novadev worktree merge` and the merge queue, which check the
merged result, do not land it. That holds for an owner in the archive too. What a task branch added to a batch the
default branch archived is a todo that was not in `todos/` where the branch left it — never told by
its folder name: a second clone can file the same brief under the same folder name. When this
checkout still has the archived todos in `todos/`, the line says to merge the default branch in
first — its merge archives them here — and to rename what is left; when the branch added a file to
one of those todos, it also says that git will stop on that file, and to move it into the archived
todo. `novadev doctor` says such a clash once, in the audit's words.

**`novadev renumber` gives a number another one and rewrites every reference to it:**

```sh
novadev renumber feature FEAT-0001-dark-mode      # → the next id nobody in the clone holds
novadev renumber batch 2026-11-29_1                   # → the next batch name of that day
novadev renumber todo 2026-11-29_1/01-beta-work       # → the next number of that batch
novadev renumber clashes                              # every PROBLEM above, in one run
novadev renumber feature FEAT-0001-dark-mode --to FEAT-0012 --by claude-code/claude-opus-5-5 --dry-run
```

- The folders move: the feature's, its test task in `totest/` and that task's archived rounds; the
  batch's; the todo's. Every text file under `.novadev/` is rewritten — `**Feature:**` and
  `**Test:**` lines, "do after" links in `todo.json`, test plans, the knowledge log, wiki pages,
  memories, the archive. A reference is an id, and the id changed.
- `--to` names the number. One that is taken — here, in another worktree, on a local branch — is
  refused. Without it novadev takes the next free one.
- `--by <actor>` records a feature's renumbering in the knowledge log (an "update" on the feature).
  Without it `novadev sync` asks for that entry. A page that only mentions the number is rewritten
  and keeps its stamps: nobody re-read it, so its author and its review date stay, and `novadev
  sync` asks for no entry.
- A line that is older than the thing renumbered is left as it is. When the feature, the batch or
  the todo was made on this branch, a line that already held the number where the branch left the
  default branch cannot mean it — an example in a page, an id of something else. Such lines are
  answered under `unsure`. That holds too when two owners of the number are already in one checkout,
  and for a line that holds the whole folder name.
- A batch that another place of the clone shares — the default branch or a sibling holds its
  todos — is not renamed: that would split it. The answer says so; renumber the todo that clashes.
  One exception: a batch whose NAME is held twice (the default branch made another batch of that
  name, or archived one) is renamed though a branch nobody has checked out shares it — somebody
  must begin — and `next` says who still has the old name. Another WORKTREE that shows it is no
  such exception, on a task branch: there work could start under both names. Renumber it in one
  worktree only — merge what the other holds, if it is wanted, and remove that worktree first.
- A batch or a todo that was in `todos/` where the task branch left the default branch, and that the
  default branch has renumbered, renamed, archived or removed since, is not the task branch's to
  renumber: it would get a third name. The command refuses and says to merge the default branch in.
- A batch in `todos/` whose name this checkout's own archive also has is two batches of one name.
  `renumber batch` renames the one in `todos/`: its own files and the refs to its todos follow, the
  archived batch is not touched, and a bare name that could mean either is answered under `unsure`.
- A todo in work has one lock, on one name. So `renumber todo` refuses a todo that is in work in
  another worktree, and one that is in work here while another worktree shows it under the same
  name: it would be in work under one name and free under the other. The answer says who holds it.
  The holder renumbers a todo only its own worktree has, and the lock follows. `renumber batch`
  asks the same of every todo of the batch, and of the batch's own lock.
- A lock is first of all a file (`working.md`). A lock file in this checkout that no worktree of
  the clone answers for — it came with a merge, or from another clone — refuses the renumbering
  too: resume it here or end it first (only the end, when another worktree shows it: resumed, it
  would be refused again).
- A todo that another place has under the same name is one todo. On a task branch it is not
  renumbered: it would have two names until the merge, and work could start on each. What needs a
  new number is a todo only this checkout has. Two exceptions. On the default branch it is
  renumbered — that is how two todos that were merged with one number are cured. And a todo the
  default branch does not have, whose number really is held twice, is renumbered though a branch
  nobody has checked out carries it too; `next` then says who still has the old number. Another
  worktree that shows it refuses, as for a batch (the owner's decision, 2026-12-02).
- `--dry-run` changes nothing and answers what would change.
- The lock this worktree holds on the batch or the todo follows it. A lock in another worktree is
  that worktree's, and is left as it is.
- Nothing outside `.novadev/` is touched. Tracked files there that name the old feature id are
  answered under `outside`.
- The answer is JSON: `renumbered` (each with `from`, `to`, `moved`, `rewritten`, `unsure`, `read`,
  `recorded`, `next`), and for `clashes` also `left` — what was not renumbered, each with its
  reason: a number a sibling also took (not this command's to decide), and a clash that is not this
  checkout's to cure now (a todo in work elsewhere, a todo or a batch another worktree shows, a batch
  another place shares). The others are
  renumbered all the same. `read` lists the lines of wiki pages, memories and other features' pages
  that were changed, for a feature, a batch and a todo: a page may have meant something else by the
  number, and only a reader can tell. Every changed page is named — its first changed line, then
  more of each page in turn up to 40 lines, and an entry that says how many more of its lines
  changed. Then run `novadev sync`: it rewrites the derived files.

**Renumber on the branch, before the merge.** There the number still means one thing, and every
mention can follow. Once two owners of a number are in one checkout, a bare `FEAT-0001` or
`<batch>/01` cannot be told apart by its text. The command then rewrites only what certainly
belongs to the one you named — its own folders, and for a feature the todos that its test plan
lists or whose gate names its test task — and answers every other line that holds the bare number
under `unsure`, untouched, for you to read.

### Review, and team mode

A reviewer (another agent, the lead, a person) re-runs the checks of a finished todo and
writes a verdict beside its record:

```sh
novadev todo review 2026-11-10_1/02 review.json
# { "verdict": "APPROVE", "by": "claude-code/claude-opus-5-5",
#   "checks": [ { "check": "bun test", "result": "547 pass, 0 fail" } ], "findings": "…", "notes": "…" }
```

It writes `ai_review.md` (**Date**, **Verdict**, **Reviewer**, `## Checks`, `## Findings`). A
second review keeps the first in the todo's `.review-history/`. A verdict needs its checks,
and a CHANGES verdict needs its findings. **A CHANGES verdict reopens a completed todo in any
project:** its state is `changes`, sync makes it a NEXT ACTION, and its batch is not complete
until a later review approves.

With `"team": true` in `.novadev/novadev.json`, a finished todo counts as completed only when
it is **approved and merged**:

| State | Means | Listed under |
|---|---|---|
| `review` | `ai_completed.md`, no APPROVE yet | WAITING ON REVIEW OR MERGE |
| `unmerged` | approved, but a commit on its `**Commits:**` line is not on the default branch yet (a sub-repo's `repo@hash` is checked against that repository's default branch); a record that names no commit must itself be committed there | WAITING ON REVIEW OR MERGE |
| `completed` | approved and merged | — |

Neither waiting state is the builder's to clear, so sync does not count them as NEXT
ACTIONS. A todo in either state takes no addendum: new work gets a new todo. The merge is
judged from git's history, which differs between clones (a shallow CI checkout lacks old
commits). So derived files leave it out: a feature's `work.md` shows an approved todo as
`completed`, and `sync --check` gives the same answer in every clone.

### Area owners — who builds and who must review

`"owners"` in `.novadev/novadev.json` says who normally takes work in an area of the product
and whose review a change there needs — the CODEOWNERS idea, by feature area and by path:

```json
{
  "lead": "paperclip/minifil",
  "owners": {
    "areas": {
      "auth": { "owner": "paperclip/dev", "reviewers": ["paperclip/reviewer", "human:anna"] }
    },
    "paths": {
      "src/billing/**": { "owner": "paperclip/dev-2", "reviewers": ["human:filipp"] },
      "irrippr:ps/**": { "reviewers": ["paperclip/reviewer"] },
      "*.sql": { "reviewers": ["human:filipp"] }
    },
    "override": ["human:filipp"]
  }
}
```

- **`areas`** are keyed by a feature's `area:`. **`paths`** are globs relative to the project
  root — `*` inside one folder, `**` across folders, `?` one character; a path without any of
  them is a file, or a folder with all that is in it; a name without a "/" (`*.sql`) is looked
  for in every folder. `"<sub-repo>:<glob>"` is a path inside a sub-repo (`"subrepos"`).
- **`owner`** is one actor: the developer who normally takes work there. **`reviewers`** are
  the actors of whom ONE must approve a change there. A rule has either or both.
- **`override`** names actors who may approve without a required review, besides a person
  and the lead (`"lead"`).

Without the setting nothing below happens: no answer carries a key more, and no review is
held. With it:

| Where | What it says |
|---|---|
| `novadev file-todo file`, `novadev todo show`, `todo list --json`, `status --json` | `suggestedOwner` on a todo a rule with an owner matches: `{ "owner", "because": ["area auth (FEAT-0003)"], "others"? }`. It is read from the features the todo names (a `**Feature:**` line, or a FEAT id anywhere in its brief) — their area, and their `touches` against the path rules — and from the paths its brief names in backticks. The owner most matching rules name; on a tie, the first in the setting. It is a suggestion: the lead still decides who takes the todo. |
| `novadev todo show` | `requiredReviewers` on a finished todo: the rules its work falls under, each with its reviewers. |
| `novadev worktree mr` | a **Required reviewers** section: the path rules that hold the files the branch changed, and the area rules of the features whose `touches` hold them. |
| `novadev todo review` | the approval itself — see below. |
| `novadev owners <path\|area>` | who owns a path or an area and who must review it; no argument lists the rules (`--json` for data). |
| `novadev sync`, `novadev doctor` | a setting novadev cannot read is a PROBLEM (an entry that is no actor, an unknown key, a sub-repo the project does not name); doctor also notes an area no feature has. |

```
$ novadev owners src/billing/totals.ts
src/billing/totals.ts — owner: paperclip/dev-2; reviewers: human:filipp
  path src/billing/**  owner: paperclip/dev-2  reviewers: human:filipp  (src/billing/totals.ts)
```

**An approval needs one reviewer of EACH matching rule.** A finished todo's work falls under
the area rules of the features its records link (`**Feature:**`) and the path rules that hold
the files its commits changed (`**Commits:**`; novadev's own folder aside — and when the
record names no commit git knows, the features' `touches` stand in for the files). When
`novadev todo review` gets an APPROVE:

- every rule has an approval from one of its reviewers → the review is the APPROVE it always
  was, with three lines more: `**Sign-offs:**`, `**Reviewed commits:**`, `**Required reviewers:**`;
- a rule is still without one → the approval is **kept as a sign-off**, and the review reads
  `**Verdict:** PARTIAL — approved by …; still needed: …`. The answer says `"approved": false`
  and `"waitingFor"`. The todo's state is `review` — in every project, team mode or not — and
  sync lists it under WAITING ON REVIEW OR MERGE with the reviewers still needed. The next
  reviewer's APPROVE adds to the sign-offs; the one that completes them is the approval;
- sign-offs are for the work as it was reviewed: they stay while the record's `**Commits:**`
  line names the same commits, and a CHANGES verdict clears them.

One reviewer named by several rules approves for all of them. An APPROVE from somebody no
rule names is kept too, and completes nothing.

**The override.** A person, the lead, or an actor of `override` may approve without the
missing reviews, with a reason:

```sh
novadev todo review 2026-11-10_1/02 review.json
# { "verdict": "APPROVE", "by": "paperclip/minifil", "checks": ["bun test — 547 pass"],
#   "override": { "reason": "Hotfix for production; the billing reviewer is away until Monday." } }
```

The review then carries `**Override:** <who> @ <when> — <why>`, and the answer an `override`
with the rules that were passed over. Any other actor's override is refused. As with a
priority, novadev does not check who is calling: the rule holds through the record.

For the rule to mean anything the actors must tell people and agents apart: builders and
reviewers that all sign as `claude-code/<model>` are one actor to novadev. Give each role its
own (`paperclip/dev`, `paperclip/reviewer`).

### `novadev worktree` — one worktree per task, across repositories

The task is a todo: one todo, one owner, one worktree, one merge request. The whole flow,
generalised from the IRRIS company's `irris-worktree`:

```sh
novadev worktree create irr-12-layout irrippr --claim irrippr:ps/layouting/ --todo 2026-11-12_2/03   # the builder
novadev worktree list [--json]          # every worktree novadev made: branch, sub-repos, claims, its todos, the locks held there
novadev worktree status irr-12-layout   # per repository: commits ahead, behind, uncommitted, diffstat
novadev worktree gate irr-12-layout     # the checks that must pass before a merge request
novadev worktree mr irr-12-layout       # the merge request's text: its todo(s), commits per repository (irrippr@hash), required reviewers, claims
novadev worktree sync irr-12-layout     # merge the default branches into the worktree (then sync --after-merge)
novadev worktree merge irr-12-layout    # the lead: a dry run; --yes merges, all or nothing
novadev worktree remove irr-12-layout   # after the merge: worktrees, links, merged branches (--force: unmerged too)
```

`create` makes `<dir>/<name>/`: a worktree of the project's repository on branch
`<branchPrefix><name>`, made from its default branch. Inside it, each sub-repo you name gets
a worktree of its own on the same branch, made from that sub-repo's default branch. A
sub-repo you do not name is a link to the main checkout's, so checks still find their
siblings; read it, never write it. The git-ignored folders `share` names (`node_modules`) are
links to the main checkout's too. The links are kept out of `git status` through the
repository's `info/exclude`. `--claim` paths belong to the worktree: one that overlaps a
claim of another worktree, or of work locked elsewhere, is refused (`--allow-overlap`
when the lead decided). The worktree is recorded in the registry,
`<git common dir>/novadev/worktrees/<name>.json`.
`novadev worktree claim <name> <path>… [--allow-overlap]` adds paths to an existing worktree's
claims, with the same check (a lock held in that worktree is its own work and never blocks
it), and refuses a path in a sub-repo the worktree has no worktree of.

`--todo <ref>` (repeatable) says which todo the worktree is for; a todo that does not exist
is refused before anything is made, and a todo that is another worktree's task, or locked
elsewhere, is said, not refused — the todo's lock is the gate. The builder then takes that
lock inside the worktree (`novadev work start <batch>/<todo>`), and every todo locked in a
worktree is recorded as the worktree's too. `list` and `status` name them, and `mr` opens
with one `Todo:` line each — its ref, title and state — for those todos and for every todo
whose record the branch wrote, also after the locks are released.

`gate` fails on any of these, per repository:

- uncommitted changes;
- whitespace errors (`git diff --check`);
- a changed file outside the worktree's claims and the claims of the locks held in it
  (`.novadev/` aside) — checked when the worktree has claims at all; with
  `"claims": "notice"` instead: a changed file under a protected path the worktree does not
  hold (*Claims as notices, and protected paths*);
- `novadev sync --check` failing in the worktree;
- a failing command from the project's `gate` setting.

Each gate command runs in that repository's worktree with `NOVADEV_WORKTREE`,
`NOVADEV_BRANCH`, `NOVADEV_BASE` and `NOVADEV_CHANGED` (the changed files, one per line) set.

`merge` runs on the main checkout, and only when every repository there is on its default
branch with no uncommitted change. It also refuses:

- an untracked file there that the branch would write;
- a branch on which a todo (or a batch) is still in work, meaning a `working` lock the branch
  added or changed. Stop it first. A paused lock may go: its pause record is meant to travel
  with the branch, and a todo's lock lands in that todo's folder, beside the locks of the
  batch's other todos;
- a second paused lock on *part* of one batch as 0.17.0 wrote them (they share the batch-root
  file): stop that part, commit, then merge.

It tries every merge with `git merge-tree` (git 2.38 or newer) and merges nothing unless all
of them would go through. Then — with `--yes` — it **checks the merged result before anything
lands**: the default branches are merged into the branch, in the worktree (what
`worktree sync` does), and the gate with the project's gate commands runs there, on exactly
the tree that would land. A failure lands nothing and goes back to the builder. What was checked is
what lands: the branch's commits are pinned before the checks, and a commit added while they
ran sends it back. Only then it
merges the sub-repos first and the project last, `--no-ff`, so records never land without
their code. If a merge still fails late (a hook refuses it), the merges this run made are
undone, so nothing is merged. Then it runs `novadev sync --after-merge`. One merge runs at a
time in a clone (a lock in the common git dir, which every worktree sees); a second one is
told to wait.

**The merge queue.** Two branches can each pass their gate and still break together. So
approved merge requests line up, and each is checked on top of what landed before it:

```sh
novadev worktree queue add <name> [--express] [--agent <actor>]   # the lead, after approval
novadev worktree queue list [--json]
novadev worktree queue run [--one]
novadev worktree queue remove <name>
```

`run` takes the head of the queue and lands it exactly as `merge --yes` does — every merge
tried, the branch brought onto the newest default branches, the gate on the merged result,
then the merges, all or nothing — and goes on to the next (`--one`: only the head). A
conflict or a failed check lands nothing: the entry is marked **failed** with its reason and
the queue goes on. (A main checkout that is dirty or off its default branch is not a branch's
failure: the run stops there and marks nothing.) The failed one goes back to its builder: `novadev worktree sync <name>`,
fix, commit, and `queue add` again (it goes to the end). The order is first in, first out;
`--express` puts an entry ahead of every normal one. The queue lives in the common git dir
(`novadev/queue.json`), is never committed, and is shown by `status` (*merge queue*),
`status --json` (`mergeQueue`) and `worktree list --json` (`queue`). `worktree remove` takes
its worktree out of the queue. `worktree merge` stays as the direct form for one branch, with
the same checks and the same one-at-a-time lock.

`sync` always ends with `--after-merge` in the worktree, so a
run that stopped at a conflict regenerates on the next one. novadev never pushes.

```json
"worktree": {
  "dir": "../_wt",
  "branchPrefix": "",
  "share": ["node_modules"],
  "linkSubrepos": true,
  "gate": { ".": ["bun test"], "irrisketch_locales": ["node ../irrippr/util/hydra-check/tutorials-lint.js tutorials"] }
}
```

| Key | Default | Means |
|---|---|---|
| `dir` | `../<project folder>-worktrees` | where worktrees go: relative to the main checkout, or absolute |
| `branchPrefix` | `""` | put before the name to make the branch (`"task/"`) |
| `share` | `[]` | names of git-ignored folders linked from the main checkout, in every repository |
| `linkSubrepos` | `true` | link the sub-repos a worktree does not change |
| `gate` | `{}` | commands per repository: `"."` is the project's own, otherwise a sub-repo's name |

## Knowledge — an Open Knowledge Format bundle

Knowledge rots when nobody can tell a fresh fact from an old guess. novadev keeps the
project's knowledge as infrastructure instead: versioned, typed, validated on every
`novadev sync`, and honest about how far each piece can be trusted.

`.novadev/knowledge/` is an [Open Knowledge Format](https://github.com/GoogleCloudPlatform/open-knowledge-format)
(OKF 0.2) bundle — the open, vendor-neutral format Google Cloud published in 2026 for
knowledge that people and agents maintain together: a folder of markdown files with YAML
frontmatter. novadev deploys it on day 0 and keeps it conformant, so anything that reads OKF
— an agent loading files into context, a search index, an OKF graph viewer — can read the
project, and the project's knowledge never depends on novadev to stay readable.

```
knowledge/
  index.md     derived: okf_version, then the load-first map — wiki pages, memories, features, log
  log.md       every change, newest day first
  wiki/        index.md + overview.md, stack.md, architecture.md, conventions.md, workflows.md, glossary.md
  memories/    index.md + one file per lesson
  features/    index.md + FEAT-NNNN-<slug>/ { feature.md, work.md, tests.md }
  <yours>/     index.md + concepts of any type — a folder the project adds, at any depth
```

**One concept per file.** Every markdown file in the bundle except `index.md` and `log.md` is
a *concept*; its path is its identity. It opens with frontmatter:

```markdown
---
type: Gotcha
title: bun test -t takes a JavaScript regular expression
description: When filtering tests by name — write a|b, never a\|b, which runs nothing.
tags: [testing, bun]
created: 2026-10-03
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-03T14:05:00+02:00 }
verified:
  - { by: human:filipp-protsenko, at: 2026-10-11T10:00:00+02:00 }
stale_after: 2027-04-09T10:00:00+02:00
sources:
  - id: found
    resource: todo:2026-10-03_1/02-filter
    title: The mutation check that passed with zero tests
---
```

OKF asks only for `type`. novadev asks more of every hand-written concept: a `title`, a
one-line `description` (the derived indexes show it, so an agent decides from one line
whether to open a file), and a `generated` stamp — who wrote the current content, in OKF's
actor form (`human:<id>`, `<tool>/<model>`, `process:<id>`), and when, as an ISO 8601
timestamp with its offset. The types are fixed per folder: `Wiki Page` in `wiki/`;
`Guardrail`, `Gotcha`, `Decision` or `Guide` in `memories/`; `Feature` for `feature.md`
(its OKF `status` — draft, stable, deprecated — is derived from `feature-status`). A folder
the project adds may hold any type (see *Folders the project adds*).

**Trust and freshness are in the file.** `verified` lists who re-checked a concept, one
event per actor: none makes it *unverified*, agents or processes only *machine-confirmed*,
a person *human-reviewed*. `stale_after` says when it is due for a re-check. novadev sets it
each time a concept is recorded, from the review days in `novadev.json` for the top-level
folder the concept sits in:

```json
"knowledge": {
  "reviewDays": { "wiki": 90, "memories": 180, "features": 365, "references": null, "*": 180 }
}
```

Any top-level folder may have its days: novadev's three, or one the project adds. `"*"`
gives its days to every concept that no entry names, the concepts at the bundle root too.
A folder set to `null` is never due, whatever `"*"` says: novadev writes no date there, and
removes one it finds. Days are whole numbers, 1 to 36500. Without `"*"`, a folder that is not
named gets no date, and no `"knowledge"` at all means no dates. `novadev sync` lists what is
past its date. A setting novadev cannot read is a problem in `novadev sync`, and
`novadev knowledge log` records nothing until `"reviewDays"` can be read: it would date
nothing, and remove the dates already written. A mistake in `"folders"` never stops it.

`sources` says what a concept was drawn from — a todo (`todo:<batch>/<todo>`, wherever the
archive moved it), a commit (`commit:<hash>`), a file or folder of the project
(`repo:<path>`), a URL — and sync checks the todos exist and tells you when a `repo:` path is
gone, because the concept may describe code that moved.

**Code that moved on.** A `repo:` source also tells sync when a concept may be out of date.
For each one, `novadev sync` asks git for the newest commit that changed the path. When that
commit is dated after the day the concept was last written or verified, the concept is a
NEXT ACTION: "its source repo:src/auth.ts changed on 2026-10-12, after the concept was last
checked (2026-10-01)" — re-check it against the code, then record a `verify` if it still
holds, or an `update`. Whole days are compared, each in its own offset: a round commits its
code after it records the knowledge, on the same day, and that never counts. Git is asked in
the folder of the path (a symbolic link is followed first), so the repository that holds it
answers — even one nested inside the project that the project's own repository ignores, like
the clones a super-repo keeps under `repos/`. Each path is asked about once per run, and only
back to the day of the oldest check.

Commit dates decide, so know what they say:

- Only the first-parent line counts: a merge is dated the day it was made, so a side branch's
  change shows up on the day it was merged. A fast-forward pull keeps the dates the commits
  were made on: what someone else committed before your last check, and you pulled after it,
  does not count.
- A re-check made in a branch together with the code it re-checked still counts when the
  branch is merged on a later day. A source is not listed when its newest commit is that merge
  and the merge did three things. It brought new stamps for the concept: a `generated` or
  `verified` its file did not have before the merge (a page the merge moved keeps the stamps
  it had, and a page it adds brings all of its own). It brought only changes of that source
  made no later than the newest of those stamps. And the line it was made on had not changed
  the source since the branch left it, or since it last merged the line in. Anything else is
  listed until the next stamp: a merge that changes the page without a stamp, code that reached
  the line in another merge (even on the same day, even before the re-check was merged), what
  a merge of the line into a branch brings, code a branch changed after its re-check, a squash
  merge or a rebase (no merge is left), a plain commit (its stamps are its check, and an import
  checked nothing), and a nested repository's code (it is never merged with the knowledge).
  When a merge counted for one source and another source is listed, the action gives both
  days: "after the concept was last checked (2026-10-04, merged on 2026-10-06)".
- A concept that cites code not committed yet is checked again once that code is committed
  on a later day: it shows as drifted then, and a `verify` settles it.
- A folder source drifts with any file in it, so a concept should cite the files it really
  describes. A folder that holds only other repositories (`repo:repos`) never drifts: no
  repository tracks it.
- A path that is gone is reported as gone, and a path inside `.novadev/` is never asked about
  (every round commits there; `novadev doctor` notes it — cite a todo as
  `todo:<batch>/<todo>`, a concept by its relative path). A deprecated concept is never
  asked about, and a shallow clone's oldest commit does not count (its parent was not
  fetched, so it seems to add every file).

Five are listed, then a count; `novadev knowledge --drifted` lists them all, with every
source that changed. Like a stale concept, it never fails `novadev sync --check`.

**Folders the project adds.** A folder beside `wiki/`, `memories/` and `features/` may hold
concepts of any type, at any depth, and gets a derived `index.md` of its own. The root map
shows it as one line, so give that line a meaning: say what the folder holds, and an agent
can decide from the map whether to open it. `"folders"` sits beside `"reviewDays"`, in the
same `"knowledge"` — keep both:

```json
"knowledge": {
  "reviewDays": { "wiki": 90, "memories": 180, "features": 365, "planner": 90 },
  "folders": {
    "planner": "What a planner user can do, stage by stage.",
    "references/tutorials": "Step-by-step guides from the vendors."
  }
}
```

The map then reads `* [planner](planner/index.md) - What a planner user can do, stage by
stage. (12 concepts)`, and a folder with no line keeps `- 12 concepts`. A folder inside
another is described by its path, in the index of the folder above it. The folders
`"folders"` names come first, in its order, then the others by name; a folder named like a
whole number (`2026`) comes before them all, in number order, because that is how a JSON
object keeps such keys. A description is one line of text; novadev writes the lines of its
own three folders itself. `novadev doctor` notes a folder that `"reviewDays"` or `"folders"`
names but that holds no concept — one still to come, or a typo (novadev's own three may
wait for their first concept) — and a `"knowledge"` with no `"reviewDays"` at all, which
dates nothing: write `"reviewDays": null` to mean it.

**Every change is recorded.** A change is two writes — the stamps in the concept, and an
entry in `log.md` — and one command makes both, for a whole batch of events or for none of
them:

```sh
novadev knowledge log events.json
```

```json
{ "events": [
  { "path": "wiki/architecture.md", "event": "update", "by": "claude-code/claude-opus-5-5",
    "note": "The kit registry moved out of the Workbench.", "ref": "2026-10-11_1/01-kits" },
  { "path": "memories/bun-test-t-is-a-regex.md", "event": "verify", "by": "human",
    "note": "The human re-ran the example." }
] }
```

`create` and `update` stamp `generated`; `verify` adds a `verified` event; `deprecate` sets
`status: deprecated` (a feature's `feature-status` too); `remove` deletes the file — never a
feature, never a page of the wiki's set. Each moves `stale_after` by the folder's review
days (a deprecated concept has none), and each appends a `**Creation**`, `**Update**`,
`**Verification**`, `**Deprecation**` or `**Removal**` line under today's date in `log.md`,
with the note, the actor and the todo. An entry is about the concept its first link names;
a note may link others. `"by": "human"` takes the person's id from git's `user.name`
(`human:filipp-protsenko`). The payload is a JSON file because a note is prose, and a
backtick in a shell argument runs a command. Every file is staged first and replaced only
when all of them are written, so a refused or failed call changes nothing. The answer is
JSON too.

**What `novadev sync` checks.** That every file in the bundle is a valid OKF concept with
the keys above; that `index.md` files are current (it rewrites them, and each feature's
derived `status`); and that the log knows every change — a concept whose `generated` or
`verified` day is newer than its newest log entry is a problem, and so is a concept that is
gone while the log still lists it as current. Changes made on or before the day of the log's
`**Initialization**` entry are covered by it. As NEXT ACTIONS it lists the concepts past
`stale_after` (five, then a count), the concepts whose `repo:` sources changed after they
were last checked (five, then a count), a concept changed since the last commit whose
`generated` stamp did not move, stamps changed since the last commit with no new log entry
(a hand-written stamp claims a check nobody recorded), a concept deleted since the last
commit without a removal, and a `repo:` source that is gone. An `index.md` sync wrote for a
folder that has no concepts left is removed. `novadev sync --check` fails on the problems, as on any.

**Links.** Concepts link to each other with plain relative markdown links — the bundle is a
graph as well as a tree — and cite work only by stable id in `sources`, because todos move
into the archive. A relative link that reaches nothing — a concept not written yet, or code
that moved — is reported by `novadev doctor` as a note: OKF allows links to knowledge not
yet written.

## Metrics and the debt budget

novadev can watch the numbers a project measures about itself: how much known debt it
carries, and how big its largest files or modules ("hubs") are. It does this without knowing
anything about the stack. You give it ONE command, and it reads the JSON that command prints.
Both settings live in `.novadev/novadev.json`, and both are off (`null`) until you set them:

```json
{
  "metrics": "bun scripts/novadev-metrics.ts",
  "debtBudget": { "maxKnown": 230 }
}
```

The command runs from the project root. It must print ONE JSON object on stdout and nothing
else. Send logs to stderr.

```json
{
  "debt": { "known": 230, "new": 0 },
  "hubs": [
    { "name": "Workbench", "measure": 11019, "over": ["loc", "publicVerbs"], "path": "src/editor/workbench/" }
  ]
}
```

| Field | Meaning |
|---|---|
| `debt.known` | findings the project has accepted as known debt — a whole number |
| `debt.new` | optional: findings nobody has accepted yet |
| `hubs[].name` | the hub's name; unique, because changes are compared by name |
| `hubs[].measure` | its size, in the project's own unit (lines, members, …) |
| `hubs[].over` | optional: the budgets it is over, e.g. `["loc"]` |
| `hubs[].path` | optional: the path of its file or folder, inside the project and relative to its root — the placement check uses it (see *Placement*) |

`debt` and `hubs` are both optional, but at least one must be there. Other keys are ignored.
Names, `over` entries and paths must each be one line of text. A path printed with
backslashes is stored with `/`, and `./` parts are dropped, so Windows and Linux give the same
snapshot. An absolute path is refused, because it would differ from one machine to the next,
and so is a path with `..`, because it would leave the project.

**Every `novadev sync`** runs the command and stores the result in
`.novadev/metrics/latest.json`. The file is tracked, so each commit shows how the numbers
moved. sync compares the numbers with the snapshot of the LAST COMMIT, so it shows everything
that changed in this round:

```
$ novadev sync
metrics: running `bun scripts/novadev-metrics.ts` …
metrics: snapshot updated — .novadev/metrics/latest.json
  since the last commit:
  ↑ known debt 230 → 238 (+8) — explained in 2026-10-01_1/01-kits
  ↓ hub Stage3D 3,304 → 3,280 (-24)
  ↑ hub Workbench 11,019 → 11,140 (+121) — explained in 2026-10-01_1/01-kits
  debt budget raised 230 → 238 by 2026-10-01_1/01-kits
  debt budget: known debt 238 of 238 ✓
```

What GREW is a NEXT ACTION, and it stays on the list on every sync until a record explains it
in a `## Debt` section, in lines this round wrote — lines the last commit does not hold. A
section explains the debt when it says why: a bare "None.", "No new debt." or "n/a" explains
nothing, and neither does a raise line with no reason. A hub is explained when the section
names it. So an old record that only gets a **Commits:** line or a note never explains new
growth. What shrank is only reported. Without git (or before the first snapshot is
committed), sync compares with the stored snapshot, any reason in a `## Debt` section counts,
and a change is listed once.

A missing or failing command — a non-zero exit, a timeout, output that is not the agreed
JSON — is a warning, never a sync failure. The stored snapshot then stays as it was, and
the checks use it; when none is stored (it was deleted after a merge conflict, say), they use
the last commit's. Output that stops printing `debt` while the snapshot has a count — or, with
a `debtBudget`, while the last commit's snapshot has one — is treated the same way: novadev
keeps the count and checks the budget against it. The command runs in a process group of its
own: on a timeout, novadev stops it and every process it started, and so does Ctrl+C. The
timeout is for the command itself. When it exits but leaves a process behind that keeps its
output open, novadev waits 2 seconds, reads the output, and stops that process. (A process
that leaves the group on purpose, like a daemon, is out of reach — and on Windows, so is a
process whose parent has already exited.)

`novadev sync --check` writes nothing. It is the gate for hooks and CI: it fails on any
problem, on a stale derived file — the snapshot and the wiki block included, each one named —
on a snapshot nobody can read, on a budget raise that plain `sync` has not written yet, on a
debt budget it cannot check, and on known debt over its budget.

**The debt budget** is the most known debt the project accepts. Debt can only go above it
on purpose. When `debt.known` is over `maxKnown`, `novadev sync` lists it as a NEXT ACTION,
and `novadev sync --check` fails. There are two ways out:
reduce the debt, or raise the budget in this round's record of the work that caused it, with
a reason. That record is `ai_completed.md`, or `ai_progress.md` / `ai_failed.md` when the
round ends with the work still in flight or set aside:

```markdown
## Debt
**Raise:** 230 → 238
The kit registry adds eight known findings. Todo 19 removes them again.
```

The raise line is `**Raise:** <the budget now> → <the new budget>`, in whole numbers
(`1,238` is fine; `1 238` and `1.238` are not, because they read differently by country).
The reason may also follow the numbers on the same line. The line may be a list item
(`- **Raise:** …`, `1. **Raise:** …`). A raise line in a quote (`> **Raise:** …`) is never
read, because a quote may hold someone else's raise; one inside an HTML comment or a code
block does not count at all. A record has at most one raise line: when a raise falls short,
sync tells you to change its numbers, not to add a second line. In a project with a
`debtBudget`, a raise line that sync cannot read for certain is a problem, and it is not
applied. Without a `debtBudget`, a `## Debt` section is free text.

Plain `sync` writes the new value into `debtBudget.maxKnown` and adds the raise to
`debtBudget.raises`: the record, its two numbers, and the date. Keep that list. Until sync has
written the raise, `sync --check` fails: run `novadev sync`, then commit `novadev.json` with
the record. Four rules keep the budget honest:

- **A raise counts only in the round it is written in.** With git, the round is everything
  since the last commit. A raise line the last commit already holds — the same two numbers,
  in any of the todo's records — is from an earlier round, even when other lines of the
  record changed since (a **Commits:** line, a note, `ai_progress.md` becoming
  `ai_completed.md`). Once a raise is committed, sync no longer reads it. Growth in a later
  round needs a raise in that round's own record. Without git, sync cannot tell one round
  from the next: a raise that is not needed when sync first sees it is used up then, and the
  list notes it with `"applied"` equal to the budget it found.
- **A raise starts at the current budget.** One written against an older budget is not
  applied, and sync says so — a raise never overrides a change someone made since.
- **A raise stops at the measured debt.** `**Raise:** 230 → 100000` with 238 known findings
  sets 238, and the list notes `"applied": 238`. One record cannot switch the gate off.
- **A raise counts once.** The list knows it by its record and its two numbers, so an old
  record never raises a budget that someone lowered later. Edit the numbers, and it is a new
  request.

Sync reads raises only from records still in `todos/`, never from the archive. The budget
goes down only by hand: when known debt is under the budget, sync lists a NEXT ACTION to
lower `maxKnown` to it, so the gain is kept. Lowering it by hand is always allowed.

**The wiki budgets block.** sync also keeps a generated block in `wiki/architecture.md`,
between `<!-- novadev:budgets:begin -->` and `<!-- novadev:budgets:end -->`: the known debt,
the budget, and the hub table. The first time, it adds a `## Budgets` section at the end of
the page. You can move the block anywhere in the page; sync rewrites it where it is. Only
marker LINES count — each marker on a line of its own, outside code — so the page can quote
the markers in a sentence or a code example. Broken markers (one missing, or two of one) are
a problem, and sync does not touch the page until they are repaired. So is a code fence that
is never closed: everything after it is code, the block too. Sync then names the line where
the fence opens and leaves the page alone, instead of adding the block again on every run.

Two more settings, both optional:

| Setting | Default | |
|---|---|---|
| `metricsWikiPage` | `"architecture.md"` | the wiki page that carries the block; `false` for no block |
| `metricsTimeoutSeconds` | `300` | how long the command may run |

`novadev doctor` checks the settings, the snapshot, the raises and the block, and never runs
the command. On a merge conflict in `latest.json`, keep either side, or delete the file, and
run `novadev sync`: it writes the file again once the command works. On a merge conflict in
`novadev.json`, keep the higher `maxKnown` and the raises of both sides, then run
`novadev sync`. `novadev deploy` and `novadev migrate-repo` refuse a `novadev.json` they
cannot read, so its settings are never replaced by fresh ones. `novadev deploy` writes a
README into `metrics/`, unless the folder already holds one of the project's own (a README
without the "managed by `novadev deploy`" line); then it keeps that one.

## Placement — where new code goes

Hubs grow when every change lands on them by default. So the loop asks "where does this go?"
twice. In the PLAN phase, before any code is written: does this todo touch a hub? Then the agent
names the smaller unit that will own the change. And in the record, after the work: every record
has a `## Placement` section.

```markdown
## Placement
- the kit registry → `src/kits/registry.ts` (new, 140 lines). Workbench 11,019 → 10,880:
  the Workbench only calls the registry now.
```

For each new unit of state or behaviour, the section names its owner, its size before → after
(in lines, or the measure the project uses), and why it is not on a hub. A record that adds
nothing new says "nothing new placed".

**The check.** `novadev doctor` and `novadev sync` report a problem when a record changed a hub
and its `## Placement` section is missing or empty; `novadev sync --check` then fails. A record
changed a hub when a commit on its `**Commits:**` line changed a file inside a hub path. novadev
asks git which files each commit changed. A move counts its old path and its new path, and a
merge counts what it brought in over its first parent. A commit that several records name
counts for each of them. A commit git does not know (another repository's, say) is skipped. So
the check sees a record once its `**Commits:**` line is written: run `novadev sync` again after
you add it, as the playbook says. A `**Placement:**` line elsewhere in the record does not
count: the section is a `## Placement` heading of its own.

**Hub paths** come from the metrics snapshot: the `path` of each hub. When the snapshot names no
hub path — there is no `metrics` command, or its hubs have no paths — they come from `hubs` in
`novadev.json`:

```json
"hubs": ["src/editor/workbench/", "src/editor/stage3d.ts"]
```

A hub path is a file or a folder, relative to the project root, without `..`. A changed file
counts when it is the hub path, or is inside it. `novadev sync` lists a hub path that is not in
the project as a NEXT ACTION, because a typo there switches the check off for that hub.

**Which records.** The work records (`ai_completed.md`, `ai_progress.md`, `ai_failed.md`) of
todos still in `todos/`, dated (`**Date:**`) on or after `placementSince` in `novadev.json`.
A record whose `**Date:**` line names no day is checked too. Archived records are not checked. `migrate-repo` sets `placementSince` to the day it runs, and a
first `novadev deploy` to the day of the deploy, so records written before the section existed
are left alone. `null` checks every record in `todos/`. If you turn on hub paths later, and the
records of the days in between should not be checked, set `placementSince` to that later day.

**CI needs the history.** The check asks git about the commits that records name. A shallow
clone (many CI systems fetch only the newest commit) does not have them, and the check then
skips them. Fetch the full history where `novadev sync --check` runs (for GitHub Actions:
`fetch-depth: 0`).

**Which features lean on a hub.** `novadev features --hubs` lists, for each hub path, the
features whose `touches:` name it — the same matching as `--touching`. The hub with the most
features comes first. It is the worklist for moving code off a hub, one feature at a time:

```
$ novadev features --hubs
features --hubs — 2 hub paths (from the metrics snapshot); features that touch them: 4 of 5

Workbench (src/editor/workbench/) — 3 features
  ● FEAT-0003  [shipped]  Copy and paste  (hub paths: 1 of 2)
  ◐ FEAT-0007  [in-progress]  Selection filter  (hub paths: 1 of 1)  ← only hub paths
  ● FEAT-0011  [shipped]  Undo history  (hub paths: 0 of 2; its path src/editor/ holds this hub)

Stage3D (src/editor/stage3d.ts) — 2 features
  ● FEAT-0011  [shipped]  Undo history  (hub paths: 0 of 2; its path src/editor/ holds this hub)
  ● FEAT-0012  [shipped]  Camera controls  (hub paths: 1 of 2)

← only hub paths: every path in the feature's `touches:` is on a hub. A search by folder
  finds it only together with all the other features on that hub. When its code moves off
  the hub, add the new path to its `touches:`, and remove the hub path once none of its
  code is left there.
```

Each line counts the paths in the feature's `touches:` that are on a hub: a hub path, or a path
inside one. A feature whose every path is on a hub is marked "only hub paths": it has no folder
of its own. A feature that is listed only because one of its paths holds the hub (a folder above
it) says so, because none of its code needs to be in the hub. A feature leaves a hub's list once
no path in its `touches:` is in the hub or holds it. `--status`, `--area`, `--touching` and
search words narrow the list, and `--touching <hub path>` shows that one hub. The hub paths are
the ones the placement check uses: the stored snapshot's, or else `hubs` in `novadev.json`. The
command only reads files. It never runs the metrics command. With no hub paths, it says how to
set them and exits with 1.

## The five companion playbooks

The loop above is what an agent runs. Five more playbooks sit beside it — the tester's, and
four for the moments when YOU start the conversation, or end it — and each deploys as a slash
command of the same name:

| You say | Playbook | What it does |
|---|---|---|
| "test it", "run the round" — or sync lists WAITING ON A TESTER | **`/novadev-test`** | the TESTER's playbook, for an agent that did not build the work: takes the round, builds the tools it needs, runs every scenario, records results with evidence, escalates only what it cannot run, then reviews and closes the round |
| "file this", a bug from your phone, "we should…" | **`/novadev-file-a-todo`** | turns what you just said into real todo folders — your words verbatim, your screenshots copied in — shows you the split, and waits for a yes before writing |
| "what should I test?" | **`/novadev-what-to-test`** | shows what the tester asked of you, helps you pick, walks you through it, and writes the verdict down |
| "I tested the selection thing — 3 broke, here is a shot" | **`/novadev-test-review`** | takes a whole round of testing you already did, in any order and any words, and files it as a formed review in that task's `test-results/` with every file attached |
| "pause", "stop here", "let's continue tomorrow" | **`/novadev-pause`** | records the work that landed, then writes into the todo's lock exactly where things stopped — the step, the state of the tree, what is next, how to resume — and offers a commit of the work in progress; the next `/novadev-work` resumes from it |

They share the loop's mechanics rather than re-deriving them, through three commands
that exist for exactly this:

```sh
novadev file-todo plan [--new-batch]    # which batch a chat request lands in, and the next number
novadev file-todo file payload.json [--new-batch]   # write the folders, the briefs, and the attachments (a part's "priority" and "after" → its todo.json)

novadev test-result tasks [query]       # resolve "16" / "the selection one" against the real queue
novadev test-result write payload.json  # one scenario's verdict ("by": who tested) → scenario-<N>.txt   (APPENDS)
novadev test-result review payload.json # a whole round ("by": who tested) → review.md                 (APPENDS)
novadev test-result escalate payload.json # the tester's ask to a person, for scenarios it cannot run → needs-human.md
novadev test-result skip payload.json   # the owner skips scenarios / the rest → skipped.md; closes the round (ai_testskipped.md)

novadev work pause <batch>/<todo> payload.json # the pause record, newest entry of the todo's lock

novadev todo addendum <ref> payload.json # {text, attachments}: a Chat addendum to an open todo's brief (files copied in)
novadev todo edit <ref> payload.json     # {title, request, context, reason}: the brief changed, the old one in .brief-history/
novadev todo cancel <ref> payload.json   # {reason}: the person decided against it → ai_failed.md (cancelled)
novadev todo priority <ref> <level> payload.json   # {by, reason}: the person (or the lead) changed its priority → todo.json (who, when, why)
novadev todo priority --changed-since <date> [--by-agent] [--json]   # the recorded changes: who, person or agent, when, why
```

All take a JSON **file**, because the content is a person's own multi-line words and
quoting that through a shell is how it gets mangled; all answer in JSON, so the agent
reads the outcome instead of guessing. The rules they own are the ones prose gets
wrong: which batch to reuse, the next `NN`, defanging a `**Feature:**` line quoted
from an old record (an unknown id there is a hard `sync` failure), what a pause must
say and what the command captures on its own, and above all **appending** — a second
walk of a scenario must never erase the first.

`novadev file-todo` files into the newest batch a conversation filed today, while nobody
has started work in it. `--new-batch` — or `"batch": "new"` beside `"parts"` in the
payload — starts a fresh batch instead: for todos that are a piece of work of their own,
which must not share a batch with what is already there ("run batch …" starts every todo
of it). The next filing without the option lands in that new batch. One filing takes at
most 8 parts; the refusal says how to file the rest (a second call, which lands in the
same batch — with `--new-batch` in the first call only). An option the command does not
know is refused by name.

## Agent integration (canonical + adapters)

The playbooks are plain markdown any agent can follow. `novadev deploy`
additionally generates thin native adapters that just route to them:

- `.claude/skills/novadev-{work,test,file-a-todo,what-to-test,test-review,pause}/SKILL.md` —
  the six Claude Code skills. They share the `novadev-` prefix on purpose: typing
  `/novadev` offers the whole set
- `.cursor/rules/novadev.mdc` — Cursor always-applied rule
- managed marker sections in `AGENTS.md` and `CLAUDE.md` (created if missing;
  re-deploy updates between the markers without touching your text) — they send every
  agent to `.novadev/knowledge/index.md` first

Everything under `.novadev/` is meant to be **committed**. Only transient junk
should be git-ignored.
