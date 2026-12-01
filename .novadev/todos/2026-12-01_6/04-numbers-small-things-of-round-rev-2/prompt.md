# prompt — numbers-small-things-of-round-rev-2

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## Three small things round rev 2 saw: a dry run of `clashes` quotes an `unsure` line as it was, a deleted worktree on a detached HEAD is not looked at, and one feature clash is said by two PROBLEM lines

(1) `novadev renumber clashes --dry-run`: the TEXT of an `unsure` line of a later renumbering is the text before the earlier renumbering of the same run; the real run quotes it after. Path and line number are the same. (2) `novadev features --new` gives out again the id held by a commit of a worktree that was on a DETACHED HEAD and whose folder was deleted without `git worktree prune`. (3) After the default branch is merged into the task branch, a feature id held twice is said by two PROBLEM lines: the older "duplicate id FEAT-NNNN (also …)", which names no command, and the line of the numbers audit.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 2, 2026-12-01), which gates todo 2026-12-01_3/01-renumber-todo-the-default-branch-also-has; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 3bb430c (src/ and bin/ unchanged since). Tools: tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh the clash, tests/tools/renumber-check.ts checks a run (wiki workflows, Test). None of the three made a scenario fail.

Reproduction of (1) (copy s3b): tests/tools/make-clash.sh; in beta `git merge main`, `novadev sync --after-merge`; `novadev renumber clashes --dry-run`, then `--by <actor>`. The todo's `unsure` line: dry run "The beta thing (FEAT-0026), for the clash fixture. See `2026-12-01_4/02` and `2026-12-01_4/03-beta-work`.", real run "The beta thing (FEAT-0027), …". `bun tests/tools/renumber-check.ts compare <dry.json> <real.json>` shows it.

Reproduction of (2) (copy s1): `git worktree add --detach <folder> main`; in it `novadev features --new thing-five` → FEAT-0034-thing-five; commit; `rm -rf <folder>`; `git worktree list` shows "<commit> (detached HEAD) prunable". On main `novadev features --new after-detached-delete` → FEAT-0034-after-detached-delete. A worktree that is locked (`git worktree lock`) and gone, or on a branch and gone, is looked at: its branch answers (the fix of 2026-12-01_2/05). Here no branch holds the commit; git still names it in `git worktree list --porcelain` (`HEAD <commit>`), so `git ls-tree` could read it. Rare, and the commit is lost to everybody unless a branch is made from it.

Reproduction of (3) (copy s3b, the same state): `novadev sync --check` prints "✗ knowledge/features/FEAT-0026-beta-thing: duplicate id FEAT-0026 (also FEAT-0026-alpha-thing)" and "✗ knowledge/features/FEAT-0026-beta-thing: FEAT-0026 is FEAT-0026-alpha-thing on the default branch main — … `novadev renumber feature FEAT-0026-beta-thing` …": "3 problem(s)" for two clashes. The plan of the round expects one PROBLEM line per clash.

Evidence: the round's test-results, files scenario-3-s3-evidence.txt (parts s3-02-orderB-trim, s3-09-orderB-cure-trim) and scenario-1-s1-evidence.txt (part s1-06-beyond).
