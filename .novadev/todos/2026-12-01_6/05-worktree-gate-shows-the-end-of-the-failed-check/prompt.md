# prompt — worktree-gate-shows-the-end-of-the-failed-check

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## When `novadev worktree gate` fails on `novadev sync --check`, it prints the last lines of the check — not the PROBLEM lines that made it fail

`novadev worktree gate`, `novadev worktree merge` and `novadev worktree queue run` quote the failed `novadev sync --check` by its last lines. On a tree with an open test round these are the "WAITING ON A TESTER" block and the count ("sync --check: ✗ 2 problem(s)"). The PROBLEM lines — here: which number is held twice, and the command that cures it — are not shown; the builder has to run `novadev sync --check` in the worktree to learn why the gate failed.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 2, 2026-12-01), which gates todo 2026-12-01_3/01-renumber-todo-the-default-branch-also-has; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 3bb430c (src/ and bin/ unchanged since). Tools: tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh the clash, tests/tools/renumber-check.ts checks a run (wiki workflows, Test). Seen in every gate that failed in scenario 3. This is the gate's excerpt (FEAT-0019, the worktree command), not the numbers feature.

Reproduction: tests/tools/make-clash.sh on a copy; in beta `novadev worktree gate beta` prints "✗ gate FAILED for beta", "- project: `novadev sync --check` failed:", then the lines "WAITING ON A TESTER — … (2):", two "◎ totest/…" lines, an empty line and "sync --check: ✗ 2 problem(s)". The two "✗ …" PROBLEM lines of `novadev sync --check` are not among them. `novadev worktree queue list` keeps even less: "the checks failed on the merged result: project: `novadev sync --check` failed:".

A direction: quote the lines under PROBLEMS (and the stale derived files) first, the tail after them.

Evidence: the round's test-results, file scenario-3-s3-evidence.txt (parts s3-01-orderA, s3-05-queue).
