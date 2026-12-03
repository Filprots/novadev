---
type: Gotcha
title: This repository's archived test results name the clash fixture's own ids and folders, so a renumbering on a copy of it lists hundreds of `unsure` lines and may rewrite old evidence
description: When you run `novadev renumber` (or tests/tools/make-clash.sh) on a throw-away copy of THIS repository and read `unsure`, `rewritten` or `git diff` — before you take a long list or a changed archive file for a defect, or for none.
tags: [testing, tester, renumber, unsure, archive, evidence, fixture, make-clash, FEAT-0026]
created: 2026-12-01
sources:
  - id: found
    resource: todo:2026-12-01_5/01-test-tools-feat-0025-round-2
    title: round rev 2 of FEAT-0025-unique-numbers-and-renumber, scenarios 3 and 4
  - resource: repo:tests/tools/make-clash.sh
generated: { by: claude-code/claude-fable-5-2-tester, at: 2026-12-02T19:25:49+01:00 }
stale_after: 2027-06-01T11:28:05+01:00
verified:
  - { by: claude-code/claude-opus-5-5-tester, at: 2026-12-03T11:28:05+01:00 }
---
The results of the test rounds of FEAT-0025 are archived in this repository, and they quote the
fixture: the next free feature id of the day (`FEAT-0026`), the folder names
`FEAT-0026-alpha-thing` and `FEAT-0026-beta-thing`, and batches of 2026-12-01. A copy of this
repository starts at the same numbers, so `tests/tools/make-clash.sh` makes exactly those names
again.[^found]

What that does to a run on a copy:

- `unsure` is long for a reason of this tree only, and it grows with every archived round: 586
  lines (the clash before the default branch is merged in) or 519 (after) in round rev 3 — 285 and
  211 in rev 2 — nearly all in `archive/…/totest/FEAT-0025-…/`. Filter them out before you read the
  rest.
- With two owners of the id in one checkout, the lines of the archive that hold the WHOLE folder
  name were rewritten in round rev 2 (85 lines in 7 files) — a real finding, fixed
  (`2026-12-01_6/02-renumber-two-owners-rewrites-older-lines`): in round rev 3 no file of the
  archive changes on a task branch, in either order. It can only show here, where old text names
  the new folder. On the default branch itself (the clash already merged) the whole folder name is
  still rewritten in old lines too — 12 files of the archive in rev 3: the known limit. And a file
  that MOVED on the branch has no old lines
  (`2026-12-02_3/05-older-lines-are-told-by-path-and-by-the-whole-li`).
- On the default branch of the copy a batch made minutes ago shares its name with batches the
  archived evidence speaks of: `rewritten` then names archived result files.

**Why:** the same list means "nothing to do" on any other project and "read all of it" here; a
tester who does not know loses time, or waves a real change of old evidence through.

**How to apply:** for a run whose `unsure` you want to read, use a fixture id the archive does not
name (`novadev renumber feature … --to FEAT-0100` first, or more features before the clash), or
filter `unsure` by path. Never run a renumbering in the real checkout of this repository to "see
what it says": it would change the archived evidence.
