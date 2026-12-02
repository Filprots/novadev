<!-- DERIVED by `novadev sync` from the frontmatter of the concepts listed here. Do not edit: it is rewritten. Change a concept, then run `novadev sync`. -->

# Gotchas

* [A `git clone` of a checkout keeps origin/HEAD, so novadev calls the source's checked-out branch the default branch — and a fresh clone has no merge driver](a-clone-of-a-worktree-has-the-wrong-default-branch.md) - When you make a throw-away copy of a project with `git clone` to test novadev in it (worktrees, the gate, merges, the numbers audit), before the first command in the copy.
* [A project root is not a worktree top — compare by containment, never by equality](worktree-tops-are-not-project-roots.md) - When code compares a project root (where .novadev/ is) with paths from `git worktree list`, `git rev-parse --show-toplevel` or a registry entry — the project may sit below its repository's top.
* [Bumping NOVADEV_VERSION stops this repository's own novadev until it is migrated](bump-the-version-last.md) - When you work on novadev itself and are about to change NOVADEV_VERSION (src/lib.ts) or package.json's version — do it last in the batch, then migrate-repo and deploy here at once.
* [This repository is public on GitHub — nothing committed here names another project's worktrees, branches, batches, todos or features](this-repository-is-public-no-names-of-other-projects.md) - When you write anything that is committed here and it came from another project — a brief filed from another project's session, a test plan or the evidence of a run on a real clone, a record, a commit message, an example in the README or a name in a test fixture.
* [This repository's archived test results name the clash fixture's own ids and folders, so a renumbering on a copy of it lists hundreds of `unsure` lines and may rewrite old evidence](this-archive-names-the-clash-fixture.md) - When you run `novadev renumber` (or tests/tools/make-clash.sh) on a throw-away copy of THIS repository and read `unsure`, `rewritten` or `git diff` — before you take a long list or a changed archive file for a defect, or for none.

# Decisions

* ["The builder never tests its own round" is a playbook rule, not a code check — actors name a model, not a session](builder-is-not-tester-by-session.md) - When you are tempted to make novadev refuse a test result or an escalation because its `by` equals the builder's actor (`**Built by:**` in ai_needstest.md).
* [A new number is found by looking at every worktree and branch of the clone — there is no counter](numbers-by-looking-not-by-a-counter.md) - When you are about to change how novadev gives out a feature id, a batch name or a todo number, or want a shared counter or a reservation file for them, or want to make a clash with a sibling worktree fail the gate.
