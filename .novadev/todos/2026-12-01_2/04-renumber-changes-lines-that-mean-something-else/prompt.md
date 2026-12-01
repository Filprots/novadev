# prompt — renumber-changes-lines-that-mean-something-else

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## With one owner, `novadev renumber` rewrites every bare mention — also lines that never meant the renumbered thing — and lists none of them to be read

When only one folder holds the number, `novadev renumber` replaces it wherever it is written under `.novadev/`. On real trees some of those mentions mean something else, and the answer gives no list to read (`unsure` is only filled when two folders hold the number). Two cases were seen. (1) On a large real project, a bare FEAT-0001 in two knowledge pages is the OLD id of repositories that were merged into the project (tables "old id → new id", ranges like FEAT-0001…0007). After `renumber feature` the tables say FEAT-0047…0007 and "| FEAT-0047 | [FEAT-0025](…) |": wrong, and silent. (2) In the clash flow itself: text that both branches have from before the number existed. This repository's own test plan says "each one past the last (FEAT-0026, 0027, 0028,". Beta's `renumber clashes` made it "(FEAT-0027, 0027, 0028," and the merge brought that line to the default branch.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 2c6aefe.

Reproduction of (2): tests/tools/make-clash.sh on a copy of this repository; in beta `novadev renumber clashes --by <actor>`, `novadev sync`, commit; on main `git merge beta`. Compare line 72 of .novadev/totest/FEAT-0025-unique-numbers-and-renumber/test-plan.md with the fork point. The answer's `rewritten` names that file (1 mention).

Reproduction of (1): a tree in which a page names the number for something else, for example a line "| FEAT-0009 | old id of another repository |" in a wiki page; `novadev renumber feature FEAT-0009`.

Not every case can be told apart by a program. Directions: on a task branch, a mention in a line that is unchanged since the merge base did not come from this branch — it could be left and listed; a mention in an authored knowledge page (not a record, not a derived file, not a link to the folder) could be listed under a "read these" key in the answer, as `outside` lists the files outside `.novadev/`.

Also seen, same root: FEAT-0009_x and FEAT-0009a are rewritten (only a digit after the id stops the match); `<batch>/1` (a short ref without the zero) and `<batch>/01-parallel` (a word of the slug) are not rewritten when the todo is renumbered. These are rare forms.

Evidence: the round's test-results, files scenario-3-scenario-3-evidence.txt (part 11-prose-line), scenario-2-scenario-2-third-pass-large-real-project-evidence.txt, scenario-2-scenario-2-second-pass-evidence.txt (the decoy lines).
