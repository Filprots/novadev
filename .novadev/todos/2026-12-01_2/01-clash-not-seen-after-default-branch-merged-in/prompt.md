# prompt — clash-not-seen-after-default-branch-merged-in

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## After the default branch is merged into a task branch, a number held twice is no longer seen: the gate passes and `novadev worktree merge` lands it

A todo number (or batch name) of a task branch that the default branch gave to something else is a PROBLEM only until the task branch merges the default branch. After that merge `novadev sync --check` passes, `novadev worktree gate` passes, and `novadev renumber clashes` answers "No number of this branch is taken by something else on the default branch." — with nothing renumbered. `novadev worktree merge` (and so the merge queue) merges the default branch in first and runs the gate on the merged result, so it lands the clash: the default branch then has one batch folder with two todos of one number. For a feature id the older line "duplicate id FEAT-NNNN (also …)" still fails the gate, but it names no command, and `renumber clashes` finds nothing to do.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 64abdfa.

Reproduction, todo-only clash (seen in copies s4c and s4d): 1. Copy with default branch main; `novadev worktree create alpha` and `beta`. 2. In alpha: `novadev file-todo file` (one part, slug alpha-work) → 2026-12-01_1/01-alpha-work; write its ai_completed.md; commit; on main `git merge alpha`, `novadev sync --after-merge`. 3. In beta, by hand: .novadev/todos/2026-12-01_1/01-beta-work/ with prompt.md and ai_completed.md; commit. 4. In beta `novadev sync --check` → exit 1, "✗ todos/2026-12-01_1: there is another batch of this name on the default branch main (01-alpha-work) …"; `novadev worktree gate beta` → "✗ gate FAILED for beta". 5. In beta `git merge main`, `novadev sync --after-merge`. Now `novadev sync --check` → exit 0, no line about the number; `novadev worktree gate beta` → "✓ gate passed for beta"; `novadev renumber clashes --dry-run` → nothing; `novadev todo show 2026-12-01_1/01` → "matches 2 todos". 6. Or, instead of step 5, on main: `novadev worktree merge beta --yes` → "✓ the gate passed on the merged result", "✓ merged beta into project main"; main has 01-alpha-work and 01-beta-work in todos/2026-12-01_1.

With both todos recorded the batch is complete, so not even the action "share the number" is printed. With the feature + batch clash of tests/tools/make-clash.sh and main merged into beta first: only "duplicate id FEAT-0026 (also FEAT-0026-alpha-thing)" and the action "share the number 01".

What I think happens (read in src/numbers.ts, not proven): `numberClashes` drops a clash when the number "existed where the branch left the default branch" (`atMergeBase`). Once the default branch is merged in, the merge base IS its tip, so the other owner's folder is at the merge base and the clash reads as a rename.

feature.md of the feature says: "a feature id, a batch name or a todo number of a task branch that the default branch gave to something else: a PROBLEM there, so sync --check and the worktree gate fail before the merge". That is what should hold after a `novadev worktree sync` too.

Evidence: the round's test-results, file scenario-3-scenario-3-4-variations-evidence.txt (parts 01-v1, 02-v3, 03-v4). Tools: tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh builds the feature + batch clash (wiki workflows, Test).
