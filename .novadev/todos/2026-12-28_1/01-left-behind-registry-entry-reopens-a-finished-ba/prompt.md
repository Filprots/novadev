# prompt — left-behind-registry-entry-reopens-a-finished-ba

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-28

## A registry entry left behind on a finished todo makes sync in every other worktree delete the batch's completed.md

Reported by a project that works in many worktrees: `novadev sync` in any other worktree deleted a finished batch's completed.md, and sync in the main checkout wrote it back. Fix it so the result of sync does not depend on the worktree it runs in.

## Context from the conversation

Cause: the shared registry still held a lock entry of the main checkout whose session ended without `novadev work stop`. Its working.md was gone and the todo was recorded, but every other worktree read the entry as work elsewhere (sweepBatches, batchesInWorkElsewhere). `work stop` could not remove it either: there is no lock file.
