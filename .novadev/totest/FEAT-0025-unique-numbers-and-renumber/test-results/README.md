# How to record results — FEAT-0025-unique-numbers-and-renumber

<!-- Seeded by novadev. Leave this file; add your own files next to it. -->

A TESTER — an agent that did not build this work — runs the scenarios in
`../test-plan.md` (`/novadev-test`) and records what actually happened, one
scenario at a time, with `novadev test-result write` — never by hand: the command appends,
so a second run never erases the first. Evidence goes beside it: logs, screenshots, the
output of the tools it built.

Check `## Revisions` at the top of the plan first — it says what changed since the last
round, so you know which scenarios are new or have different expectations this time.

A scenario the tester cannot run itself — a real device, a login only a person holds, a
judgement of how something feels — is escalated with `novadev test-result escalate`: the
smallest thing a person must do, in `needs-human.md` here. That is the only part of a
round that waits on a person. They answer through `/novadev-what-to-test`, or give the
tester what it was missing so it can run the scenario itself.

Per scenario, a result reads:

```markdown
## Scenario 1 — <name>
pass | fail | partial — <what actually happened>
**Tested by:** <actor>
```

Write down what the plan did not ask about but you noticed anyway — that off-script
observation is usually the most valuable thing in the folder.

When every scenario has a result (or is skipped by the owner), the tester reviews the
round: judges each scenario against its expected outcome, writes `ai_confirmed.md` on the
originating todo(s), files follow-up todos for whatever failed, and closes the plan. The
round — plan and results — is then archived to `archive/<year>/totest/FEAT-0025-unique-numbers-and-renumber/rev<N>-<date>/`,
and the feature's `tests.md` links to it. So this folder is always just the round in
front of you.
