# ai_confirmed — batch-name-lands-when-the-todo-folder-names-are

**Date:** 2026-12-03
**Test:** FEAT-0025-unique-numbers-and-renumber
**Verdict:** passed-with-followups
**Feature:** FEAT-0025
**Tested by:** claude-code/claude-opus-5-5-tester

## What the tester found
Round rev 5, six scenarios, all run by the tester on throw-away copies; nothing was escalated. Four scenarios passed as the plan defines pass and fail. Two are **partial**: their written Expect held, but a fail condition was reached (scenario 1: the cure is refused in the flows the plan names), or a variation reached it (scenario 2: a `doctor` PROBLEM, and a feature cured on main).

- **Scenario 1 — partial.** This todo's scenario. The same-folder shape never lands: in six copies (order A, order B, `novadev worktree merge` alone, the queue alone, `renumber batch` in both orders), `sync --check` and `doctor` each say it in ONE line, "there is another batch of this name on the default branch main, in its archive (…) — the merge would leave one name with two batches. Renumber yours …", before the merge and on the merged result, never "merge first". The gate, `worktree merge` and `queue run` answer "nothing merged", and the archived batch stays byte for byte the same. But in all six the CURE is refused, because the stale worktree alpha, which still carries the archived batch whose todo has the same folder name, counts as "another worktree that shows" beta's batch (finding 1). The refusal's way on (`git merge alpha`) conflicts in order A. After `novadev worktree sync alpha` (not named) the cure renames, `unsure` holds exactly the spark lines that may mean either batch, renumber-check passes, it lands, and main archives it on its day. (`scenario-1-scenario-1-s1-evidence.txt`)
- **Scenario 2 — partial.** Every stale shape (main renumbered a todo, removed one and archived, renamed a batch), looked at BEFORE the sync: no PROBLEM, clashes nothing, `renumber todo` and `renumber batch` refused with "… it has been … since … Merge the default branch in", and the merge cures it. A real clash beside a stale carry (OWN=1) is still a PROBLEM in all four. On the large real clone (read only; 50 worktrees besides main, 42 carry archived batches) there are 2 reports and both are true; on a sparse copy of it, after main follows its own two NEXT ACTIONs, the 38 stale worktrees that carry the old pairs get no report. But `doctor` in the stale worktree of renamed-on-main still says PROBLEMS (1), naming a `renumber batch` that is refused there (finding 2). And a variation: after main renumbers one of two features with one id, every stale worktree's gate fails on "duplicate id", and `renumber feature` there gives a third id, which then conflicts (finding 3). (`scenario-2-s2-evidence.txt`, `scenario-2-s2b-evidence.txt`)
- **Scenario 3 — pass.** `renumber batch` is refused, dry run too, while a todo of the batch is in work in another worktree, on main (batch-twin-held) and on a task branch (exception-batch-held), and in a clone with a committed batch-root lock. Nothing moves. After `work stop` (or `work stop --take`) it renames, and a lock of this checkout follows (working.md, registry, `work stop` on the new name). `novadev status` never showed one todo in work twice. (`scenario-3-s3-evidence.txt`; its result heading lost its first words to a shell slip of the tester's, see Off-script.)
- **Scenario 4 — pass.** Refused in both worktrees with the same way on, the holder named; a parked branch: both renumbered, `next` names it; the way on, followed literally (`git merge s2`, `git worktree remove`, renumber, `worktree merge`), lands one name. No dead end: every state tried has a way out, though in the same-folder state the working one is not named (finding 1). (`scenario-4-s4-evidence.txt`)
- **Scenario 5 — pass.** The lock-file refusal offers only the end while another worktree shows the todo, both ways without one, and each leads on. The file-in-shared line names the file and git's "CONFLICT (file location)"; followed, the merge, the cure and the landing work. `doctor` says one line. (`scenario-5-s5-evidence.txt`)
- **Scenario 6 — pass.** The earlier clashes (a feature, a batch name, a todo number; both orders): one PROBLEM line per number, nothing lands before the cure, dry run = real run, archive unchanged, two ids / names / numbers land after. With 41 checkouts and 62 branches: +8, −9, +9 ms against the default branch's CLI (medians of 9); renumber dry runs about 200 ms. (`scenario-6-s6-evidence.txt`)

## Tools built for it
Todo `2026-12-03_1/01-test-tools-feat-0025-round-5`, commit 587b6bb, all in `tests/tools/`:
- `lock-cases.sh`: reads the rev 5 refusals; `main-shared` looks before the sync and takes OWN=1; `clone` ends the lock and renames; eight new cases (`batch-twin-held`, `batch-own-lock`, `batch-added-elsewhere`, `parked-exception`, `exception-way-on`, `take-start-alone`, `take-stop-alone`, `main-shared-feature`).
- `archived-batch-cases.sh`: `same-folder-two`, `same-folder-held`; the stale cases look before the sync and take OWN=1; `file-in-shared` follows its line to the merge.
- `make-clash.sh --same-folder`; `copy-project.sh --branch-worktrees --sparse` (a large clone's stale worktrees).
Documented in the wiki's workflows page (*Test*).

## Escalated to the human
none

## Off-script findings
- **Finding 1, the cure of this todo's shape is refused by a stale carrier.** `renumberBatch` asks whether another worktree shows the batch by folder names; a worktree that only carries the ARCHIVED batch is taken for one. The same question words main's `next` wrongly after `renumber batch` there. → `2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`
- **Finding 2, `doctor` in a stale worktree** after main's cure of a batch name in todos/ and the archive: PROBLEMS (1), and its command is refused there. → `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`
- **Finding 3, a feature cured on main** is a PROBLEM in every worktree that added nothing (the in-checkout "duplicate id" line); the gate fails, and `renumber feature` gives a third id. 2026-12-02_5/03 for features. → `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`
- **Small:** the file of 06 (5) is named only once committed; "it archives the rest" where main renamed it; `renumber batch` on main says nothing about a todo another worktree added to the batch and has in work (no double work; that worktree renames its batch again later). → `2026-12-03_2/04-numbers-small-things-of-round-rev-5`
- Held beyond the steps: a todo in work under two names was never seen, in any case of this round. Nothing landed through `novadev worktree merge` or the queue with a number or name held twice. No file under `.novadev/archive/` was changed by a renumbering. On a copy of the large real clone, main's own cures leave no stale worktree reported.
- The result of scenario 3 is headed "Scenario 3 — and locks": the tester's shell ran the backticks of the title (`renumber batch`) as a command. The plan's title is "`renumber batch` and locks". The text below the heading is whole; the file was left as the command wrote it.
- The three findings of rev 3 that are still open (`2026-12-02_3/04`, `05`, `06`) were not filed again, and none got in the way of a scenario.

## Conclusion
This todo's fix does what its brief asked: a batch name held twice no longer lands when the folder names are the same, in any order and through every merge command. But its cure is blocked wherever a stale worktree still carries the archived batch, which on a real clone is almost everywhere. Finding 1 must be fixed before the shape can be cured without help. The round's other two findings are the same lesson once more: a rule taught to one place (`numberClashes`) is missing in the next (`renumberBatch`'s carriers, `doctor`'s own line, the feature check).

## Follow-ups
`2026-12-03_2/01-cure-refused-by-a-stale-carrier-of-the-archived`, `2026-12-03_2/02-doctor-in-a-stale-worktree-names-a-refused-cure`, `2026-12-03_2/03-a-feature-cured-on-main-is-a-problem-in-every-wo`, `2026-12-03_2/04-numbers-small-things-of-round-rev-5`
