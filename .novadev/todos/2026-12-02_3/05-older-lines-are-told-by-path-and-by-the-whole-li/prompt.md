# prompt — older-lines-are-told-by-path-and-by-the-whole-li

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## Which lines are "older than the branch" is decided by the file's path and the whole line: a file moved on the branch is rewritten, and with one owner here the other owner's whole folder name is rewritten too

`novadev renumber` leaves a line that was there where the branch left the default branch. It finds such a line by reading the SAME PATH at that commit and comparing whole lines. Three corners follow. (1) A file that moved on the branch (as `novadev totest --round` moves a closed round's results into the archive on a task branch) has no old lines: every mention in it is rewritten, also in evidence from before the branch. (2) A line edited on the branch for another reason is rewritten. (3) In a NEW line, with one owner of the id in the checkout (the default branch not merged in), the OTHER owner's whole folder name is rewritten as well: "FEAT-0026 is FEAT-0026-alpha-thing on main" — the sentence novadev's own PROBLEM line prints — becomes "FEAT-0027 is FEAT-0027-alpha-thing on main", a folder that does not exist; after the default branch is merged in, the same line becomes "FEAT-0027 is FEAT-0026-alpha-thing on main". So the two orders of one cure still differ, for a new line.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 3, 2026-12-02), which gates the five todos of batch 2026-12-01_6 and 2026-12-01_4/01; their ai_confirmed.md have the review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch numbers-followups at f0561bc (src/ and bin/ unchanged since 1cafc18). Tools, all in tests/tools/ (wiki workflows, Test): copy-project.sh makes the throw-away copy, make-clash.sh the clash (new in this round: --shared-batch, --archived), clash-to-merge.sh runs a clash to the merge, lock-cases.sh builds the lock cases, renumber-check.ts checks a run. Scenario 3, beyond its steps; the gate of 2026-12-01_6/02 named (2) as the riskiest thing. As written, scenario 3 passed: no old line of the archive changes in either order.

Reproduction of (1) and (2): `tests/tools/make-clash.sh <copy>`; in beta append a word to one line of an archived result that names FEAT-0026-beta-thing, `git mv` another archived result file that names it, commit; `novadev renumber clashes --by <actor>`; `git diff --stat -- .novadev/archive`: 2 files — the edited line, and all 14 mentions of the moved file (e.g. "duplicate id FEAT-0027 (also FEAT-0027-alpha-thing)" in evidence of round rev 1). Both files are under `rewritten`, not under `unsure`.
Reproduction of (3): `make-clash.sh` in two copies; in beta of the second `git merge main` and `novadev sync --after-merge`; in both append to beta's `ai_completed.md` the line "FEAT-0026 is FEAT-0026-alpha-thing on main: this one has to be renumbered.", commit, `novadev renumber clashes`. First copy: "FEAT-0027 is FEAT-0027-alpha-thing on main: …". Second copy: "FEAT-0027 is FEAT-0026-alpha-thing on main: …".

Directions: for (3), the audit already knows the folder the default branch holds under the id (`theirs` of the clash): never rewrite that whole name, in either order. For (1), ask git where the file was at the branch point (`git diff -M --name-status <merge base> HEAD`) before deciding that it has no old lines.

Evidence: the round's test-results, file scenario-3-s3-evidence.txt (parts s3-T, s3-U).
