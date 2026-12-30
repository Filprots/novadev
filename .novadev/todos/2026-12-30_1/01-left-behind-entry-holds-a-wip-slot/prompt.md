# prompt — left-behind-entry-holds-a-wip-slot

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-30

## A registry entry left behind on a todo that waits for its tester still takes a slot of the work-in-progress limit

A project's lock entry stayed in the registry after its working.md was deleted by hand. The todo waited for its tester, so 0.18.0 did not see it as left behind: every other worktree counted it against the holder's limit, and `novadev work stop` said there is no lock to release.
