---
type: Wiki Page
title: Workflows
description: "Exact commands to install (bun link), run (bun bin/novadev.ts vs the linked novadev, which is this working tree), test (bun test, ~110–170 s, 869 tests; a tester's tools in tests/tools/), and release a version (the bump places, migrations, migrate-repo + deploy here and in consumer projects); no CI, no hooks, no secrets."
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
generated: { by: claude-code/claude-fable-5-2, at: 2026-12-01T18:08:41+01:00 }
stale_after: 2027-03-01T18:08:41+01:00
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
bun test                     # the whole suite: 869 tests in 46 files, ~110–170 s (verified 2026-12-01, branch same-numbers with master merged in: 167 s)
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
never the linked `novadev`. Built for round `FEAT-0025-unique-numbers-and-renumber` (2026-12-01).

- `tests/tools/copy-project.sh <source checkout> <new folder> [--worktrees N] [--branches M] [--keep-default]`
  — a throw-away copy: `git clone --no-hardlinks`, the remote removed, branch `main` made and
  checked out, `novadev deploy` of this checkout's CLI (a fresh clone lacks the merge driver).
  `--worktrees` and `--branches` add plain git worktrees and parked branches.
- `tests/tools/make-clash.sh <copy>` — the clash two clones would make: worktree `alpha` makes
  a feature and a filed todo with novadev and is merged into `main`; worktree `beta` gets, by
  hand, a feature with the same id, a todo with the same number in a batch of the same name, and
  a test task.
- `bun tests/tools/renumber-check.ts baseline <project> <folder>` before a renumbering, then
  `bun tests/tools/renumber-check.ts check <project> <answer.json> [<folder>]` after it and after
  `novadev sync`, before the commit — is the renumbering complete, and did nothing else change?
  It compares the files with HEAD by its own token rules, and what `sync --check`, `doctor`,
  `links`, `status`, `todo list` and `features` say with the baseline. What differs beyond the
  number is printed to be read (stamps, log entries); exit 1 when a check fails. On a tree of
  8,000 files it takes about 45 s.
- `bun tests/tools/time-commands.ts <folder> <another CLI's bin/novadev.ts> [runs]` — times
  `sync --check`, `doctor` and `file-todo plan` with this checkout's CLI and with another one.
- `bun tests/tools/audit-numbers.ts <any checkout of a clone>` — what the numbers audit says in
  every worktree of that clone; read-only, so it may be pointed at a real project.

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
`.gitattributes` merge block and the clone's `novadev-derived` merge driver; refuses while
migrations are pending) → `novadev sync`. Deploying into the other projects changes them: it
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
`2026-12-01_2`, commit 1bd4644).
So does `totest --round` on a task branch (todo 2026-11-29_1/02, 2026-12-01): no layout change, but
`sync --check` now fails where a gate names a closed round — a consumer worktree in that state must
open the new round before its gate passes again.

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
