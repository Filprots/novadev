# prompt — renumber-batch-the-default-branch-also-has

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## `novadev renumber batch` in a worktree, for a batch the default branch also has: the lock stops guarding the todo in the other checkouts, and nothing says so

When a batch is on the default branch and a worktree renumbers it, the other checkouts keep it under the old name until that worktree is merged. The lock and the registry entry follow the new name (that part works). But in the main checkout the same todo, under the old name, now shows as open with no holder, and `novadev work start` on it is taken while the worktree holds it. `novadev renumber batch` (and `todo`) says nothing about a batch or todo that the default branch or another worktree also carries under the same name — where there is no clash to cure.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 64abdfa.

Reproduction (seen in copy s6, the setup of scenario 6): 1. On main `novadev file-todo file` with two parts → 2026-12-01_1/01-first-thing, 02-second-thing; commit. 2. `novadev worktree create w --todo 2026-12-01_1/01-first-thing`; in w `novadev work start 2026-12-01_1/01-first-thing --agent <actor>`. 3. In w `novadev renumber batch 2026-12-01_1` → 2026-12-01_2. 4. On main: `novadev todo list` shows "2026-12-01_1/01-first-thing (open)"; `novadev work start 2026-12-01_1/01-first-thing --agent <another actor>` answers "taken": true; `novadev status` says "in work — 2 todo(s)": one todo under two names. For comparison, a worktree that has the batch as 2026-12-01_2 is refused ("is in work in another worktree").

Scenario 6 of the round passed as written: the lock, the registry, `worktree mr`, the waypoint and the stop all follow the new name.

A direction: when the batch (or the todo folder) is also held under the same name by the default branch or by another worktree, it is shared, not a clash — the command could refuse without a `--force`-like word, or say in its answer who else still has the old name.

Evidence: the round's test-results, file scenario-6-scenario-6-evidence.txt (part 04-lock-guard).
