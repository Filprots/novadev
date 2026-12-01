# prompt — renumber-read-misses-changed-knowledge-lines

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## `read` in the answer of `novadev renumber` misses changed lines of knowledge pages: a batch or a todo answers none, and the limit of 40 is spent in path order

`read` is the list of knowledge lines a renumbering changed, "for somebody to read: a page may have meant something else". Two gaps. (1) Only `renumber feature` answers it. `renumber batch` and `renumber todo` change lines of wiki pages, memories and feature pages too, and their answer has no `read` key. (2) The 40 lines are taken in path order: one page with many mentions uses the whole limit, and every page after it is not listed — only `rewritten` names its file.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 2, 2026-12-01), which gates todo 2026-12-01_3/01-renumber-todo-the-default-branch-also-has; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 3bb430c (src/ and bin/ unchanged since). Tools: tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh the clash, tests/tools/renumber-check.ts checks a run (wiki workflows, Test). Scenario 2 (second pass, and step 7).

Reproduction of (1): on a copy of this repository, after `git branch -D same-numbers` in the copy (the batch is shared otherwise): `novadev renumber batch 2026-11-12_1` — keys of the answer: kind, from, to, moved, rewritten, unsure, next; 11 lines of authored knowledge pages changed (feature pages, a memory's `todo:` source, wiki/workflows.md). `novadev renumber todo 2026-11-29_1/01 --to 7`: 9 lines. On a copy of the large real project, `renumber batch <a batch 98 knowledge pages name>`: 102 lines. tests/tools/renumber-check.ts prints them ("a batch or a todo answers no read").

Reproduction of (2) (copy s2c): add 45 lines "- row N: covered by FEAT-0009." to knowledge/features/FEAT-0001-deploy-and-adapters/feature.md and one line "| FEAT-0009 | the OLD id of a repository that was merged in: it must stay |" to knowledge/wiki/conventions.md; commit; `novadev renumber feature FEAT-0009 --dry-run`. `read` holds 40 lines of the feature page and the line "more lines changed than are listed here"; the wiki line is rewritten and is not under `read`. On the copy of the large real project the same run listed all 8 lines of the two pages that map old ids (rev 1, finding 4) only because the one page with 112 mentions comes last in path order.

The playbook (phase 10, Numbers) says of `read`: "lines of knowledge pages it changed — a page may have meant something else", for every kind. Directions: answer `read` for a batch and a todo too; spend the limit per file (the first few lines of each changed page, then how many more), so that every changed page is named under `read`.

Evidence: the round's test-results, files scenario-2-s2-second-pass-evidence.txt (parts s2-12-second-pass-batch-todo, s2-16-read-limit) and scenario-2-s2-large-real-project-evidence.txt (parts s2-15-large-read, s2-17-large-batch).
