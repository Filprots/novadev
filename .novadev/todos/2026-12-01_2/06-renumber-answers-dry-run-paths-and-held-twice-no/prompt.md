# prompt — renumber-answers-dry-run-paths-and-held-twice-no

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## Two small things in what `novadev renumber` answers: the dry run of `clashes` names stale paths, and the log note always says "held twice"

(1) `novadev renumber clashes --dry-run` with more than one clash: for a later clash it names files at the path they have BEFORE the earlier renumbering of the same run. The real run names them where they are. So the dry run and the real run do not list the same files. (2) The log entry `renumber feature --by` writes for the renumbered feature always ends "<id> was held twice." — also when the feature had the id alone.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 64abdfa.

Reproduction of (1) (seen in copy s3): tests/tools/make-clash.sh; in beta `novadev renumber clashes --dry-run`, then `novadev renumber clashes --by <actor>`. The batch item of the dry run lists .novadev/knowledge/features/FEAT-0026-beta-thing/work.md and .novadev/totest/FEAT-0026-beta-thing/test-plan.md; the real run lists both under FEAT-0027-beta-thing. Everything else is the same.

Reproduction of (2) (seen in copy s2): `novadev renumber feature FEAT-0009-todo-filing --by <actor>` on a copy of this repository; knowledge/log.md gets "Renumbered: FEAT-0009-todo-filing is now FEAT-0026-todo-filing (`novadev renumber feature`). FEAT-0009 was held twice."

Also noted, no defect: with --by a memory whose only change was a `todo:` source in its frontmatter gets an update entry; without --by `novadev sync` does not ask for that one. And `renumber batch <batch> --to <a name of another day>` is accepted.

Evidence: the round's test-results, files scenario-3-scenario-3-evidence.txt (part 04-dry-vs-real) and scenario-2-scenario-2-evidence.txt (part 06-three-diffs).
