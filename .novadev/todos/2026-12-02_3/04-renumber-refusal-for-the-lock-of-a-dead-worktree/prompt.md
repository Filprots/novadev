# prompt — renumber-refusal-for-the-lock-of-a-dead-worktree

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-02

## The refusal of `novadev renumber todo` for a lock a deleted worktree left names a folder that is gone and advice nobody can follow; `novadev work stop` says there is no lock

When a worktree that held a todo is deleted (`rm -rf`, no `novadev worktree remove`), every list says the todo is open — `novadev todo list`, `novadev status` ("in work — none"), and `novadev work start` takes it. Only `novadev renumber todo` still honours the registry entry: "… is in work in <the deleted folder> (<holder>): its lock would go on guarding the old number only. It is renumbered where it is in work, or after that work has stopped." It does not say that the worktree is gone, and neither thing it names can happen. `novadev work stop <the todo>` and `novadev work stop <the todo> --take` answer "… is not in work — there is no lock to release" and leave the entry.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 3, 2026-12-02), which gates the five todos of batch 2026-12-01_6 and 2026-12-01_4/01; their ai_confirmed.md have the review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch numbers-followups at f0561bc (src/ and bin/ unchanged since 1cafc18). Tools, all in tests/tools/ (wiki workflows, Test): copy-project.sh makes the throw-away copy, make-clash.sh the clash (new in this round: --shared-batch, --archived), clash-to-merge.sh runs a clash to the merge, lock-cases.sh builds the lock cases, renumber-check.ts checks a run. Scenario 6, step 6: the plan asks to find, with `novadev help` and `novadev work`, how the lock is cleared. Neither says it. What clears it: `novadev worktree remove <name>` (it removes the lock with the worktree's entry), or any `novadev work start` that is taken, of any todo (it prunes the entries of worktrees that are gone) — found by reading src/registry.ts (`pruneGone`, `locksElsewhere`). After that the todo is renumbered.

Reproduction: `tests/tools/lock-cases.sh <new folder> dead-worktree` (its line says: refused; the refusal says the worktree is gone: no; `work stop --take` says 'no lock to release': yes; after `novadev worktree remove`: renumbered).

Directions: `renumber todo` treats an entry whose worktree is gone as `novadev work start` does (it holds nothing) — or refuses and says so, with the command that clears it. Also seen there: `novadev status` lists the deleted worktree under "worktrees" with "… in work (<holder>)" and no word that its folder is missing, while `novadev worktree list` marks it "[MISSING]".

Evidence: the round's test-results, file scenario-6-s6-evidence.txt (parts s6-06, s6-06b, s6-06c).
