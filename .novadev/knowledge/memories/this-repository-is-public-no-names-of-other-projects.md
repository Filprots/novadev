---
type: Gotcha
title: This repository is public on GitHub — nothing committed here names another project's worktrees, branches, batches, todos or features
description: When you write anything that is committed here and it came from another project — a brief filed from another project's session, a test plan or the evidence of a run on a real clone, a record, a commit message, an example in the README or a name in a test fixture.
tags: [privacy, public, github, records, evidence, briefs, commit-messages, testing, tester, file-a-todo, history, rewrite]
created: 2026-12-02
sources:
  - id: decided
    resource: todo:2026-12-02_1/01-no-names-of-other-projects-before-the-push
    title: the owner's decisions of 2026-12-02, before a push
generated: { by: claude-code/claude-fable-5-2, at: 2026-12-02T18:23:06+01:00 }
stale_after: 2027-05-31T18:23:06+01:00
---
`github.com` serves this repository to everyone. What is committed and pushed stays readable in the
history for good, also after a later commit removes it from the files.[^decided]

So nothing committed here names the inside of another project: not its worktrees, branches, batches,
todos or features, and not a project the repository does not name already. Write a placeholder
instead, the same one each time: `<worktree 1>`, `<batch 1>`, `<todo A>`, `FEAT-0001-<feature 1>`,
`<another project>`, "a large real project". Counts, timings and novadev's own wording stay as
printed: they are the evidence.

**Why:** on 2026-12-02, before a push, the unpushed commits held two worktree names and four batch
names of a real clone (in a test plan, in evidence, in a record and a review), and a project name with
three feature names and a branch name (in two briefs filed from that project's session, in a README
example and in a test fixture that had borrowed them). The owner had them removed. Because a new
commit would not have taken them out of the history, 22 commits that were never pushed were written
again — the owner's own exception to "never rewrite history" — and every mention of their old hashes
in records, briefs and evidence was corrected in the commit that added this memory.

**How to apply:**
- A tester who reads a real clone masks names when it writes the result, not afterwards
  (`novadev test-result write` is append-only for a reason).
- A builder's plan says "the real clone" and a count, not which worktrees.
- A brief filed from another project's session says "another project", and quotes that project's
  words without its names.
- An example in the README and a name in a test fixture are invented (`FEAT-0007-magic-link`,
  `02-dark-mode`, branch `task-branch`), never borrowed from a brief.
- Before a push: `git log origin/master..master` is what becomes public. Search it, files and
  messages, for names that are not here already. Found after a commit and before the push, the cure
  is the owner's decision — ask, do not rewrite and do not push.
