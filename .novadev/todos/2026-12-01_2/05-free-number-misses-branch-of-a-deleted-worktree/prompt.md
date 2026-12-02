# prompt — free-number-misses-branch-of-a-deleted-worktree

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## A new number does not look at the branch of a worktree whose folder was deleted without `git worktree prune`

`novadev features --new` gave out a feature id that a local branch already holds, when that branch belongs to a worktree whose folder is gone but which git still lists (as "prunable"). The folder is not there to be read, and the branch is skipped because git says a worktree has it checked out.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 64abdfa.

Reproduction (seen in copy s1b): 1. Copy with default branch main; `novadev worktree create a`. 2. In a: `novadev features --new in-a` → FEAT-0026-in-a; commit. 3. `rm -rf` the worktree folder of a (no `git worktree prune`); `git worktree list` shows it as prunable. 4. On main `novadev features --new after-delete` → FEAT-0026-after-delete: the same id. 5. After `git worktree prune` the same command gives FEAT-0027.

The audit catches it later (on branch a, once main has the other FEAT-0026). The allocation should not have made it: a branch whose worktree folder is missing can be read with `git ls-tree`, like a branch no worktree has checked out.

Evidence: the round's test-results, file scenario-1-scenario-1-evidence.txt (part 10-deleted-worktree).
