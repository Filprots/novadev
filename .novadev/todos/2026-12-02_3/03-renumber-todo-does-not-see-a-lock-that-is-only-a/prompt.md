# prompt — renumber-todo-does-not-see-a-lock-that-is-only-a

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## `novadev renumber todo` looks at the registry only: a PAUSED lock that travelled with a merge (a `working.md` on the default branch, no registry entry) is renumbered, and both names are resumed

A todo is "in work" by its lock file `working.md`; the registry in the git folder is its mirror. `novadev renumber todo` asks the registry alone. A paused lock that was committed, merged with `novadev worktree merge` (a paused lock travels) and whose worktree was removed is a file on the default branch with no registry entry: `novadev todo list` and `novadev status` say "paused … by <holder>" in every checkout, and `novadev renumber todo` in a worktree made afterwards renumbers the todo together with its `working.md`. `novadev work start` then resumes it under the new name there ("resumed": true, from "paused") and under the old name on the default branch: one todo, in work twice.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 3, 2026-12-02), which gates the five todos of batch 2026-12-01_6 and 2026-12-01_4/01; their ai_confirmed.md have the review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch numbers-followups at f0561bc (src/ and bin/ unchanged since 1cafc18). Tools, all in tests/tools/ (wiki workflows, Test): copy-project.sh makes the throw-away copy, make-clash.sh the clash (new in this round: --shared-batch, --archived), clash-to-merge.sh runs a clash to the merge, lock-cases.sh builds the lock cases, renumber-check.ts checks a run. Scenario 6 ("try other ways around the lock: … a paused lock"). While the registry has the entry a paused lock is refused like a working one — in the holder's worktree, in a sibling and on main.

Reproduction: `tests/tools/lock-cases.sh <new folder> paused-travels`. By hand: on main a batch with 01-first-thing, committed; `novadev worktree create w --todo <batch>/01-first-thing`; in w `novadev work start <batch>/01-first-thing --agent <holder>`, `novadev work pause <batch>/01-first-thing <payload>`, `novadev sync`, commit; on main `novadev worktree merge w --yes` ("merged"), `novadev worktree remove w`. The registry's `locks/` is empty; `.novadev/todos/<batch>/01-first-thing/working.md` on main says `state: paused`; `novadev status`: "in work — 1 todo(s): ‖ … PAUSED". `novadev worktree create b`; in b `novadev renumber todo <batch>/01-first-thing` → exit 0, 03-first-thing, `rewritten` names `…/03-first-thing/working.md`. In b `novadev work start <batch>/03-first-thing --agent <a second actor>` → "taken": true, "resumed": true; on main `novadev work start <batch>/01-first-thing --agent <a third actor>` → the same. `novadev status` on main: "in work — 2 todo(s)", both at the waypoint of the pause.

The same holds for any lock file without its registry entry (a clone on another machine, where the registry never was). A direction: besides the registry, read the todo's own `working.md` in this checkout — and the batch-root lock that covers it — and refuse as for a lock held here.

Evidence: the round's test-results, file scenario-6-s6-evidence.txt (part s6-11).
