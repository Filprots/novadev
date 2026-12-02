# ai_needstest — renumber-read-misses-changed-knowledge-lines

**Date:** 2026-12-02
**Test:** FEAT-0025-unique-numbers-and-renumber
**Feature:** FEAT-0025
**Built by:** claude-code/claude-fable-5-2

## Why a tester is needed
`read` over a real knowledge bundle with a hundred pages: is every changed page named, and can a person still act on the list?

## Verified automatically already
`bun test` in a memory box: 882 pass, 0 fail, 46 files. The tests of this todo are named in its `ai_completed.md` and in the plan, by finding.

## What is riskiest
The length of `read` on a large project; the tester's own checker expects the old rule.
