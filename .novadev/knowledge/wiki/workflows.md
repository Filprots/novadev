---
type: Wiki Page
title: Workflows
description: "Exact commands to install (bun link), run (bun bin/novadev.ts vs the linked novadev, which is this working tree), test (bun test, ~110–175 s, 894 tests; a tester's tools in tests/tools/), and release a version (the bump places, migrations, migrate-repo + deploy here and in consumer projects); no CI, no hooks, no secrets."
tags: [workflows, install, run, test, release, version, deploy, dogfooding]
sources:
  - resource: repo:package.json
  - resource: repo:bunfig.toml
  - resource: repo:tests/setup.ts
  - resource: repo:tests/helpers.ts
  - resource: repo:tests/tools
  - resource: repo:src/migrations.ts
  - resource: repo:src/sync.ts
  - resource: repo:src/deploy.ts
  - resource: repo:README.md
generated: { by: hq/claude-opus-5-5, at: 2026-12-10T18:25:11+01:00 }
stale_after: 2027-03-10T18:25:11+01:00
---

# Workflows

## Install (development machine)

```sh
git clone https://github.com/Filprots/novadev.git && cd novadev
bun link            # puts `novadev` on PATH (~/.bun/bin/novadev → this clone's bin/novadev.ts)
```

No build step, no install step: there are no dependencies. Bun >= 1.4 is required.

## Run

- `novadev <command>` — the linked CLI. **It runs this working tree's `src/`**, so an
  edit takes effect immediately, in every project on the machine that uses the linked
  command — including this repo's own `.novadev/` bookkeeping. A half-finished change in
  `src/` can break `novadev sync` / `novadev knowledge log` for the round you are in;
  keep the tree runnable, or run bookkeeping commands from a clean checkout.
- `bun bin/novadev.ts <command>` — the same entry point, explicitly. Run from inside a
  project: the CLI finds `.novadev/` by walking up from the cwd.
- `novadev help` / `novadev --version`.

## Test

```sh
bun test                     # the whole suite: 894 tests in 46 files, ~110–180 s (verified 2026-12-03, branch numbers-round4: 179 s)
bun test tests/work.test.ts  # one file
bun test -t "novadev work stop"   # by test name
```

`bunfig.toml` preloads `tests/setup.ts`, which removes this run's fixture folders
(`$TMPDIR/novadev-test-<pid>-*`) after the last file. Tests build fixture projects with
`tests/helpers.ts` and run the real CLI as a subprocess — they never touch this repo's
`.novadev/`. `package.json`'s `test` script is just `bun test`.

There is no type-check, lint or format command (see [stack](stack.md)).

### Tools for a tester's round (`tests/tools/`)

Not tests: `bun test` does not run them. They drive what fixtures cannot show — the CLI on a copy
of a real project, with real worktrees and real merges. Each prints its usage when it is run
without arguments. In a copy, run the CLI under test as `bun <this checkout>/bin/novadev.ts …`,
never the linked `novadev`. Built for round `FEAT-0025-unique-numbers-and-renumber` (rev 1 and
rev 2, 2026-12-01; rev 3 and rev 4, 2026-12-02; rev 5, 2026-12-03). The case tools and the clash
tools take the actor of their fixtures from `ACTOR` (default: the tester of the round they were
built for).

- `tests/tools/copy-project.sh <source checkout> <new folder> [--worktrees N] [--branches M] [--keep-default]`
  — a throw-away copy: `git clone --no-hardlinks`, the remote removed, branch `main` made and
  checked out, `novadev deploy` of this checkout's CLI (a fresh clone lacks the merge driver).
  `--worktrees` and `--branches` add plain git worktrees and parked branches. Since round rev 5:
  `--branch-worktrees` makes every branch of the source a branch of the copy with a worktree on it
  (`<new folder>-wt/<branch>`, the committed state only — what a large clone's stale worktrees
  hold), and `--sparse` checks out only `.novadev` on main and only what the numbers audit reads in
  the worktrees, without `deploy`: a copy of a large real clone in which main can follow its own
  NEXT ACTION and `audit-numbers.ts` then reads every stale worktree (39 worktrees, about 30 s).
- `tests/tools/make-clash.sh <copy> [<actor>] [--new-batch] [--todo-only] [--shared-batch] [--archived] [--same-folder]`
  — the clash two clones would make: worktree `alpha` makes a feature and a filed todo with novadev
  and is merged into `main`; worktree `beta` gets, by hand, a feature with the same id, a todo with
  the same number in a batch of the same name, and a test task. WHICH clash the todos make depends
  on the copy unless you say it: with an open batch of today on `main`, alpha's `file-todo` reuses
  it and the two todos share a batch (a todo-number clash); without one, alpha's batch is fresh and
  the batches only share the name (a batch clash). `--shared-batch` gives `main` such an open batch
  first, `--new-batch` forces a fresh one. `--todo-only`: two recorded todos and no feature — with
  `--new-batch` a complete batch. `--archived`: after alpha's merge `main` finishes and archives
  the batch, so the other owner of the number is in the default branch's ARCHIVE. `--same-folder`
  (since round rev 5): beta's todo gets alpha's FOLDER name, and a spark names the shared full ref
  — two batches that only share folder names; with `--archived`, `alpha` is the stale worktree
  that still carries the archived batch (`clash-to-merge.sh --archive-day` knows the shape).
- `tests/tools/clash-to-merge.sh <copy> [<actor>] [--merge-main-first] [--no-merge-attempt] [--no-cure]`
  — after `make-clash.sh`: the check, `doctor` and the gate in `beta`; `novadev worktree merge` and
  the merge queue from `main` (and whether anything landed); the cure with `renumber clashes` — dry
  run, real run, `compare`, the archive's diff, `sync`, the checker; then the gate and the merge.
  `novadev worktree merge` merges `main` INTO the worktree first, so after one attempt "the cure
  before the default branch is merged in" no longer exists: `--no-merge-attempt` keeps it,
  `--merge-main-first` is the other order by hand. The answers stay in `<copy>-clash-run/`.
  Since round rev 4: `--queue-only` (the merge queue alone, before the cure and after it — no
  `novadev worktree merge` at all), `--cure-batch <batch>` (`renumber batch` instead of
  `renumber clashes`) and `--archive-day` (after the landing, on `main`: `doctor`, the batch's
  `completed.md` set back, `novadev sync`, and whether the batch the fixture archived changed).
- `tests/tools/archived-batch-cases.sh <new folder> [<case>…]` — a batch the default branch has
  ARCHIVED and what a task branch still has of that name: nine cases, each in a fresh copy, one
  line each (about 30 s for all), the whole output per case in a log. `two-todos` is the full run
  of a branch that added two todos to an archived batch (records, a spark and a test task that name
  both batches' todos; checked by `renumber-check.ts`). `same-folder` and `same-folder-cure`: a
  second batch of the same name whose todo has the folder name of an archived one (round rev 4: it
  lands, and the cure rewrites the archived record). `stale`, `stale-renumbered`, `stale-removed`,
  `renamed-on-main`: worktrees that added nothing (rev 4: three of the four are called a clash).
  `branch-archives`, `file-in-shared`: a branch that archives, and a merge that conflicts. Since
  round rev 5 (eleven cases): `same-folder-two` (two todos, one with an archived folder name, to the
  merge: rev 5, the cure is refused while `alpha` carries the archived batch, and works after
  `novadev worktree sync alpha`) and `same-folder-held` (the same with a todo in work in `alpha`:
  every way out); the stale cases say what the worktree answers BEFORE its sync, and `OWN=1` gives
  it a todo of its own first (a real clash beside the stale carry); `file-in-shared` follows its
  PROBLEM line to the landing. A CONFLICT it shows is git's line, not the PROBLEM line that quotes
  the word.
- `tests/tools/lock-cases.sh <new folder> [<case>…]` — `novadev renumber` against a todo that is in
  work, or that another place also has: nineteen cases, each in a fresh copy, one line each (about
  26 s for all). An answer is one word with the reason of a refusal, read off its sentence
  ("refused (one todo: the default branch has it)", "refused (a lock that is only a file)", …); a
  refusal the tool does not know is printed as "error" — then read the log and teach the tool the
  sentence. The ten cases of rev 3: `holder`, `elsewhere`, `batch-lock`, `paused` (refused),
  `own-todo` (the lock follows), `then-start`, `sibling`, `parked-branch`, `paused-travels` (in
  work twice in rev 3, refused since rev 4), `dead-worktree`. Since rev 4: `exception`,
  `exception-window`, `exception-held` (a todo whose number really is held twice while a second
  worktree of the same branch carries it), `exception-batch`, `exception-batch-held` (the same for
  a batch name; rev 4: in work twice), `main-shared` (`main` renumbers one of two todos merged with
  one number: what the worktrees say before and after their sync), `take-start`, `take-stop` (the
  two ways out of a lock that is only a file), `clone` (a `git clone` with three committed locks).
  Since rev 5 (27 cases; the refusals "another worktree shows it" and "moved on the default branch:
  merge it in"): `batch-twin-held`, `batch-own-lock`, `batch-added-elsewhere` (`renumber batch` and
  the locks: elsewhere, its own, a todo another worktree ADDED to the batch), `parked-exception`
  (the exception that stays: a branch nobody has checked out), `exception-way-on` (a refusal's way
  on followed literally), `take-start-alone`, `take-stop-alone` (a file lock with no other
  checkout), `main-shared-feature` (`main` cures two features with one id: rev 5, every stale
  worktree fails its gate). `main-shared` looks before the sync too and takes `OWN=1`; `clone` ends
  the batch lock with `--take` and renames.
- `bun tests/tools/renumber-check.ts baseline <project> <folder>` before a renumbering, then
  `bun tests/tools/renumber-check.ts check <project> <answer.json> [<folder>]` after it and after
  `novadev sync`, before the commit — is the renumbering complete, and did nothing else change?
  It compares the files with HEAD by its own token rules, and what `sync --check`, `doctor`,
  `links`, `status`, `todo list`, `features`, `knowledge --stale` and `knowledge --drifted` say
  with the baseline. It also checks the stamps (`generated`, `verified`, `stale_after`) of every
  concept that is not under `recorded`, and every line under `unsure` (on disk, left, holds the old
  number). `read`, for a feature, a batch and a todo alike (since round rev 3): every entry with a
  line number is on disk and changed; EVERY changed authored knowledge page is named, by its first
  changed lines in order; a page with more changed lines has one `line: 0` entry whose count is
  right; at most 40 lines carry a number (one per page when more than 40 pages changed), spent
  page by page. It knows two owners of one number and a cure (the baseline's lines about the
  number are gone). Since round rev 4, check 11: a batch renamed while the ARCHIVE of the same
  checkout has a batch of the old name — no file of the archived batch changed, the old name is
  left only where it certainly means the archived batch or is listed under `unsure`, and no ref to
  a todo of the archived batch got the new name. What differs beyond the number is printed to be
  read; exit 1 when a check fails. Two answers of one tree (a feature, then a todo) are checked together when they are joined
  into one `{ "renumbered": [...] }`. On a tree of 8,000 files it takes about 40 s.
  `bun tests/tools/renumber-check.ts compare <dry-run.json> <answer.json>` — does the dry run name
  what the real run did (folders, paths, mentions, the text of `unsure` and `read`, `outside`)?
- `bun tests/tools/time-commands.ts <folder> <another CLI's bin/novadev.ts> [runs]` — times
  `sync --check`, `doctor` and `file-todo plan` with this checkout's CLI and with another one.
- `bun tests/tools/audit-numbers.ts <any checkout of a clone>` — what the numbers audit says in
  every worktree of that clone; read-only, so it may be pointed at a real project.
- `bun tests/tools/numbers-crosscheck.ts <any checkout of a clone>` — a second opinion on that
  audit, with no code of `src/numbers.ts`: every number held twice in a checkout and against the
  default branch's tip (its archive too), without the audit's exceptions. Since round rev 3 also a
  batch name that is in `todos/` AND in the archive of one checkout, and two batches of one name
  that share no todo number. Read-only. A line it prints that the audit does not say, and that no
  exception explains, is a duplicate the audit misses.

Evidence from a copy of another real project goes into this repository's records with that
project's names written `<…>` (worktrees, branches, batches, todos, actors, the host name): this
repository has a remote.

## Debug

- `novadev doctor` — read-only structure check, exit 1 on problems.
- `novadev sync --check` — writes nothing; names every stale derived file and every
  problem. Use it to see what `sync` *would* change.
- `novadev status`, `novadev links`, `novadev knowledge --stale|--drifted`,
  `novadev features --touching <path>`.
- To reproduce a bug, write a fixture test: `project()` + `run(root, 'sync')` from
  `tests/helpers.ts` is the quickest harness.

## Release a version

Read off the release commits (`git log --oneline`: `novadev 0.14.0 — …`). Up to 0.15.0
everything landed in **one commit**; 0.16.0 landed as one commit per todo, each with its code,
tests and docs, and the bump in a last `novadev 0.16.0 — …` commit (the owner's choice for a
large batch). Either way:

1. Code + tests + `README.md` + the affected `templates/` (playbooks, folder READMEs).
2. Bump the version in **both** `package.json` `version` and `NOVADEV_VERSION` in
   `src/lib.ts` (`tests/migrations.test.ts` fails if they differ).
3. If the `.novadev/` layout or `novadev.json` settings change, append a `Migration`
   (`to`, `title`, `run`) to `MIGRATIONS` in `src/migrations.ts`, in version order; it
   must be safe to re-run and honour `dryRun`. A version with no layout change needs no
   migration — `migrate-repo` then only stamps the version.
4. Add a paragraph for the version to the README's *Upgrading* section (what changed for
   an existing project). Keep `bin/novadev.ts` HELP in step.
5. `bun test` green.
6. Commit as `novadev X.Y.Z — <what it gives>`.

Then, in **this repo** and in every project that uses novadev: `novadev migrate-repo`
(applies pending migrations, refuses a dirty tree without `--force`; `--dry-run` previews)
→ `novadev deploy` (refreshes playbooks, adapters, READMEs, and since 0.16.0 the
`.gitattributes` merge block and the clone's `novadev-derived` merge driver — since
2026-12-10 also the `novadev-concept` driver and the same block in the clone's
`info/attributes`; refuses while migrations are pending) → `novadev sync`. Deploying into the other projects changes them: it
waits for the owner's go-ahead. Until then `novadev sync` in an older project stops with
"repo is at X, installed novadev is Y".

UNVERIFIED: which consumer projects exist besides this one — the tests name a
`thph-consumer-test` batch (`tests/review31-findings.test.ts`).
Releases are not tagged (`git tag` lists none, 2026-11-10).
Commit `772a96c` (2026-11-04) added `todo edit` and attachments to `todo addendum`
without a version bump; the README's 0.15.0 paragraph already describes them.
A feature commit between releases waits for the next bump (772a96c waited for 0.16.0; so did
the commits of batch 2026-11-10_1). Batch 2026-11-24_1 (a todo's recipient; scenario numbers
above 99) went live on 0.18.0 without a bump, on purpose: a bump stops `novadev sync` in every
open worktree of a consumer project until it merges the stamped default branch, and IRRISketch
had about twenty open worktrees mid-run. Such a change needs no `migrate-repo`; `novadev deploy`
in each consumer project refreshes the playbooks (until then `novadev doctor` there says the
playbooks differ from the installed novadev).

Batch 2026-11-24_3 (testing by a tester agent: `/novadev-test`, `test-result escalate`, WAITING ON
A TESTER) went live on 0.18.0 the same way, and for the same reason; it also left the derived
`tests.md` wording ("Human test rounds") as it was, because changing derived text makes
`novadev sync --check` — the worktree gate — fail in every open consumer worktree until it syncs.

Two more changes sit on 0.18.0 without a bump: `"wipExempt"` (commit 1928bb0, 2026-11-27) and
`file-todo --new-batch` (todo 2026-11-12_1/05, 2026-12-01). Each has its "Since <date> (still
0.18.0 …)" paragraph or setting row in the README; neither changes the layout or a derived file.
So do the clone-wide numbers and `novadev renumber` (todo 2026-11-29_1/01, 2026-12-01): no layout
change, but a task branch whose number the default branch gave to something else now fails
`novadev sync --check` until `novadev renumber clashes` is run there — also after that branch has
merged the default branch (the first test round found that case passing; fixed in batch
`2026-12-01_2`, commit 641e74d).
So does `totest --round` on a task branch (todo 2026-11-29_1/02, 2026-12-01): no layout change, but
`sync --check` now fails where a gate names a closed round — a consumer worktree in that state must
open the new round before its gate passes again.
Batch `2026-12-01_6` and todo `2026-12-01_4/01` (2026-12-02) change only what commands refuse and
print: `renumber todo` refuses a todo in work where its lock would guard one name only, a failed
gate quotes the PROBLEM lines, and `novadev sync` words the heading of held batches anew. No derived
file changes.
Batch `2026-12-02_5` (2026-12-03) the same: what a task branch made is asked of the merge base, so a
consumer worktree that only still carries what its default branch renamed or archived no longer
fails its gate, and one whose batch only shares folder names with an archived batch now does;
`renumber` refuses on a task branch what another worktree shows. No derived file changes.

## Editing the playbooks

Edit `templates/skills/*.md` (canonical), never `.novadev/skills/*.md` or
`.claude/skills/*/SKILL.md` (deployed copies, overwritten by the next `novadev deploy`).
Run `novadev deploy` here afterwards so this repo's copies match, and `bun test` —
`tests/docs.test.ts` asserts sections and phrases of the playbooks.

## CI, hooks, environments, secrets

- **No CI** (no `.github/`, no other pipeline config) and **no git hooks** installed.
  `novadev sync --check` is designed as the hook/CI gate for consumer projects.
- No environments, no services, no secrets. The only environment variables read are
  optional: `CLAUDE_PID`, `CLAUDE_CODE_SESSION_ID` (`src/work.ts`), and `GIT_*` handling.
- Pushing, merging, tagging and publishing are the human's decision (the playbook does
  not authorise them).
