# ai_completed — renumber-takes-a-todo-the-feature-page-names-as

**Date:** 2026-12-01
**Feature:** FEAT-0025
**Commits:** 1bd4644

## Prompt
The tester: with two owners of an id, a todo the feature page merely names ("not to be confused with …") counted as the feature's own, and the other owner's `**Feature:**` line was rewritten without a word.

## What I did
- `todosOf` (`src/renumber.ts`) no longer takes the todos a `feature.md` names. Certain are only: the todos the feature's test plan lists, and the todos whose gate or confirmation names its test task. Every other bare mention is answered under `unsure`.

## Placement
nothing new placed — `todosOf` got smaller.

## Verification
- `tests/renumber.test.ts`, the two-owner test: the feature page now names its own todo and, as "not to be confused with", the other owner's. Neither record is rewritten; both lines are under `unsure`. The test fails on the code the tester tested.
- Full suite in a memory box: 852 pass, 0 fail, 45 files.
