# prompt — renumber-takes-a-todo-the-feature-page-names-as

**Source:** chat-initiated, filed by the agent with /novadev-file-a-todo — 2026-12-01

## With two owners of a feature id, `novadev renumber feature` rewrites the OTHER owner's record when the feature page merely names that todo

When two feature folders hold one id in one checkout, `novadev renumber feature` rewrites only what is certainly the renumbered feature's. "Certainly" includes every todo its feature.md names. A feature page also names todos that are not its own. Then the other owner's record gets the new id in its `**Feature:**` line, the lines are not listed under `unsure`, and `novadev sync` reports nothing: the other feature silently loses its todo.

## Context from the conversation

Found by the tester of round FEAT-0025-unique-numbers-and-renumber (rev 1, 2026-12-01), which gates todo 2026-11-29_1/01-parallel-worktrees-same-numbers; that todo's ai_confirmed.md has the whole review. Tester: claude-code/claude-fable-5-2-tester. CLI tested: branch same-numbers at 2c6aefe.

Reproduction (seen in copy s4b): 1. tests/tools/copy-project.sh makes the throw-away copy, tests/tools/make-clash.sh builds the feature + batch clash (wiki workflows, Test). Run make-clash.sh, then get both features into one checkout (in beta: `git merge main`, `novadev sync --after-merge`). 2. Add one sentence to knowledge/features/FEAT-0026-beta-thing/feature.md: "Not to be confused with the alpha thing of `2026-12-01_1/01-alpha-work`." Commit. 3. `novadev renumber feature FEAT-0026-beta-thing --dry-run` lists .novadev/todos/2026-12-01_1/01-alpha-work/ai_completed.md (2 mentions) under `rewritten`; `unsure` has 3 lines instead of 5. 4. The real run changes alpha's record: `**Feature:** FEAT-0026` → `**Feature:** FEAT-0027`, "The alpha thing (FEAT-0026)" → "(FEAT-0027)". After `novadev sync` there is no PROBLEM; alpha's work.md lists no todo, beta's lists both.

Without that sentence the same run is right (scenario 4 of the round passed as written): alpha's two lines are under `unsure` and untouched.

The decision memory numbers-by-looking-not-by-a-counter says: "a wrong `**Feature:**` line is worse than one somebody is asked to read". A direction: a todo the feature page names is a hint, not proof — proof is the test plan's `todos:` and a gate that names the test task; or a named todo counts only when the other owner's page does not name it and its record names no other feature of that id.

Evidence: the round's test-results, file scenario-3-scenario-3-4-variations-evidence.txt (part 04-v2).
