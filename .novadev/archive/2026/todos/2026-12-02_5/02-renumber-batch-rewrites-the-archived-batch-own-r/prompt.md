# prompt — renumber-batch-rewrites-the-archived-batch-own-r

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## `novadev renumber batch` with two batches of one name changes a file of the ARCHIVED batch when a todo folder name is in both

With a batch in `todos/` and a batch of the same name in the archive of one checkout, `novadev renumber batch <batch>` is meant to rename the one in `todos/` and leave the archived one byte for byte. When a todo folder name is in both (`todos/<batch>/02-alpha-work` and `archive/<year>/todos/<batch>/02-alpha-work`), the full ref `<batch>/02-alpha-work` is rewritten everywhere — also in the archived todo's own `ai_completed.md`, which then names the NEW batch for itself. The file is listed under `rewritten`; nothing says that it is the archived batch's.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 4, 2026-12-02), which gates todos 2026-12-02_3/01, 02 and 03; their ai_confirmed.md have the review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch numbers-round4 at 8bc47b8 (src/ and bin/ as in 6134cf2). Tools, all in tests/tools/ (wiki workflows, Test): copy-project.sh makes the throw-away copy; archived-batch-cases.sh (new in this round) builds nine cases of an archived batch, lock-cases.sh (19 cases now) the cases of locks and of a todo another place has, each with one line per case and a log; clash-to-merge.sh runs a clash to the merge; renumber-check.ts checks a run. Scenarios 1 and 2 ("a file of the archived batch changed" is a fail condition of both); reached by a variation. With different folder names the archived batch is untouched in every run of the round.

Reproduction: `tests/tools/archived-batch-cases.sh <new folder> same-folder-cure` prints "… `novadev renumber batch 2026-12-02_4` → 2026-12-02_5; files of the ARCHIVED batch it changed: 1 (2026-12-02_4/02-alpha-work/ai_completed.md)". The state is the one of the todo beside this one (a second batch of the same name with the same todo folder name), merged into main with plain `git merge`; then on main `novadev renumber batch <batch>`. `git diff -- .novadev/archive`: "-… See `2026-12-02_4`, `2026-12-02_4/02-alpha-work`, `2026-12-02_4/02` and `2026-12-02_4/01-open-thing`." becomes "+… See `2026-12-02_4`, `2026-12-02_5/02-alpha-work`, `2026-12-02_4/02` and `2026-12-02_4/01-open-thing`."

What I think happens (read in src/renumber.ts, `renumberBatch`, the two-batch path; not proven by a test): the full refs of this batch's todos are replaced in every document, with no exception for the archived batch's own files, and a folder name both batches have counts as this batch's. `tests/tools/renumber-check.ts` has a check for it since this round (check 11: "<batch> (archived): N of its file(s) changed").

Evidence: the round's test-results, file scenario-1-s1-evidence.txt, part s1-10 (the diff, twice: by hand and from the tool).
