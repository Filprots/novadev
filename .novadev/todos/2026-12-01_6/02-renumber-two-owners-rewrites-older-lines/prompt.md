# prompt — renumber-two-owners-rewrites-older-lines

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## With two owners of a feature id in one checkout, `novadev renumber` rewrites lines that are older than the branch when they hold the feature's whole folder name

After the default branch is merged into the task branch (both owners of the id in one checkout), `novadev renumber clashes` — and `renumber feature` — replaces the renumbered feature's WHOLE folder name wherever it is written, also in lines that were there before the branch. Before that merge the same run leaves those lines and lists them under `unsure` ("older than the thing renumbered … it cannot mean it"). So the two orders of one cure do not rewrite the same files, and the rule "a line older than the branch is left" holds in one order only.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 2, 2026-12-01), which gates todo 2026-12-01_3/01-renumber-todo-the-default-branch-also-has; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 3bb430c (src/ and bin/ unchanged since). Tools: tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh the clash, tests/tools/renumber-check.ts checks a run (wiki workflows, Test). Scenario 3, step 5 ("compare the paths of the two answers").

Reproduction on a copy of this repository, whose archived results of round rev 1 name the fixture's folder "FEAT-0026-beta-thing": tests/tools/make-clash.sh in two copies. Order A (copy s3) — in beta `novadev renumber clashes --by <actor>`: `rewritten` is 10 + 3 files, all beta's own; 285 lines under `unsure`; `git diff --stat -- .novadev/archive` is empty. Order B (copy s3b) — in beta `git merge main`, `novadev sync --after-merge`, then the same command: `rewritten` is 18 + 4 files; 85 lines changed in 7 files that were there before the branch — five files of archive/2026/totest/FEAT-0025-unique-numbers-and-renumber/rev1-2026-12-01/test-results/ (scenario-3.txt, scenario-3-scenario-3-evidence.txt, scenario-3-scenario-3-4-variations-evidence.txt, scenario-4.txt, scenario-4-scenario-4-evidence.txt) and the briefs 2026-12-01_2/03 and 2026-12-01_2/06. rev 1's scenario-3.txt then says "beta … got BY HAND FEAT-0027-beta-thing" and "knowledge/features/FEAT-0027-beta-thing: FEAT-0026 is FEAT-0026-alpha-thing on the default branch main". These lines are under `rewritten`, not under `unsure`; `novadev worktree merge beta --yes` then brought them to main.

What I think happens (read in src/renumber.ts, not proven by a test): in `renumberFeature`, when another folder holds the id (`alone` is false), the first `replaceIn` of the whole folder name runs over every file with no `kept` lines; `olderLines` is asked only on the one-owner path. For a todo, the full ref `<batch>/<folder>` is replaced the same way on both paths.

On a project whose old text never names the new folder this cannot show: a line that holds a feature's whole folder name before the feature existed is rare. Here it changed earlier test evidence. Also seen, same path: with two owners `next` says "Change the ones that mean FEAT-0027-beta-thing" for all 211 lines under `unsure`, though nearly all were there before either feature; where the branch point is known (the first parent's fork from the default branch) they could be told apart as in order A.

The same rewriting happens on the default branch itself (scenario 4: the clash already merged) — there no branch point helps, and the plan lists that as a known limit.

Evidence: the round's test-results, file scenario-3-s3-evidence.txt (parts s3-06-orderA-cure, s3-03-orderB-dry-summary, s3-11-orderB-history, s3-12-orderB-merge).
