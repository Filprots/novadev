// A second test round on a task branch (batch 2026-11-29_1, todo 02). A round a tester closed stays in
// totest/ on a task branch, because the sweep archives on the default branch only. `novadev totest --round`
// archives that one round where it is — the same destination the sweep uses — and opens the next
// revision from it, so fixes can go back to a tester before the merge. A gate that names a closed round
// is a PROBLEM on the branch (`sync --check` fails there), not five problems on the default branch
// after the merge. And after the merge the default branch is clean, with every round and its results.
import { describe, expect, test } from 'bun:test';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { setFrontmatter, todayStamp } from '../src/lib.ts';
import { REPO, commitAll, completed, exists, feature, git, project, read, run, tempDir, todo, write } from './helpers.ts';

const TASK = 'FEAT-0001-shell';
const TODO = '2026-11-20_1/01-shell';
const FIX = '2026-11-21_1/01-fix-focus';
const TESTER = 'claude-code/tester';
const PLAN = `.novadev/totest/${TASK}/test-plan.md`;
const ROUND1 = `.novadev/archive/2026/totest/${TASK}/rev1-2026-11-20`;
const ROUND2 = `.novadev/archive/2026/totest/${TASK}/rev2-2026-11-22`;

function scenario(n: number): string {
  return `## Scenario ${n} — Step ${n}\n\n**Priority:** normal\n**Steps:**\n1. Do ${n}.\n\n**Expect (pass):** ${n} works.\n**Watch for (fail):** ${n} breaks.\n`;
}

const record = (slug: string) => completed(slug).replace('**Feature:** none — test fixture', '**Feature:** FEAT-0001');
const gate = (slug: string) => `# ai_needstest — ${slug}\n\n**Date:** 2026-11-20\n**Test:** ${TASK}\n**Feature:** FEAT-0001\n**Built by:** claude-code/builder\n\n## Why a tester is needed\nThe screen.\n`;
const confirmed = (slug: string) => `# ai_confirmed — ${slug}\n\n**Date:** 2026-11-20\n**Test:** ${TASK}\n**Verdict:** passed-with-followups\n**Feature:** FEAT-0001\n**Tested by:** ${TESTER}\n\n## What the tester found\nBoth ran.\n`;

/** Change keys of the open plan's frontmatter, as the builder or the tester does by hand. */
function setPlan(root: string, updates: Record<string, string>): void {
  write(root, PLAN, setFrontmatter(read(root, PLAN), updates));
}

/**
 * A project in git on `main` with FEAT-0001 and one finished todo; then, on branch `task-branch`,
 * the builder's first round: a 2-scenario plan at revision 1 that gates the todo.
 */
function firstRoundOnBranch(): string {
  const root = project({ archiveGraceDays: 30 });
  feature(root, 'FEAT-0001', 'shell');
  todo(root, TODO, { 'ai_completed.md': record('01-shell') });
  git(root, 'init', '-q', '-b', 'main');
  commitAll(root, 'the work');
  git(root, 'checkout', '-q', '-b', 'task-branch');
  openFirstRound(root);
  commitAll(root, 'round 1 opened');
  return root;
}

function openFirstRound(root: string): void {
  write(root, PLAN, `---\nid: ${TASK}\ncreated: 2026-11-19\nupdated: 2026-11-19\nstatus: awaiting-test\nrevision: 1\nlast-tested:\ntodos: ${TODO}\nfeature: FEAT-0001\nscope: the shell\n---\n\n# Test plan — ${TASK}\n\n## Revisions\n\n- 2026-11-19 (rev 1) — first plan.\n\n${scenario(1)}\n${scenario(2)}\n## Out of scope\n\nNothing.\n`);
  write(root, `.novadev/totest/${TASK}/test-results/README.md`, 'guide\n');
  write(root, `.novadev/todos/${TODO}/ai_needstest.md`, gate('01-shell'));
}

/** The tester's results for both scenarios of the open round. */
function results(root: string, words: string): void {
  for (const n of [1, 2]) write(root, `.novadev/totest/${TASK}/test-results/scenario-${n}.txt`, `## Scenario ${n}\n\npass — ${words}\n\n**Tested by:** ${TESTER}\n`);
}

/** The tester closes the open round: results in, the gate of `ref` closed, the plan reviewed. */
function closeRound(root: string, ref: string, day: string, words: string): void {
  results(root, words);
  rmSync(join(root, '.novadev/todos', ref, 'ai_needstest.md'));
  write(root, `.novadev/todos/${ref}/ai_confirmed.md`, confirmed(ref.split('/')[1]!));
  setPlan(root, { status: 'reviewed', verdict: 'passed-with-followups', 'last-tested': day, todos: '' });
}

/** Round 1 closed on the branch by its tester, and the follow-up todo the tester filed, fixed by the builder. */
function firstRoundClosedOnBranch(): string {
  const root = firstRoundOnBranch();
  closeRound(root, TODO, '2026-11-20', 'round one');
  todo(root, FIX, { 'ai_completed.md': record('01-fix-focus') });
  commitAll(root, 'round 1 closed, the follow-up fixed');
  return root;
}

/** The builder hands the fix back: the gate on the follow-up todo, and the todo in the plan's list. */
function gateTheFix(root: string): void {
  write(root, `.novadev/todos/${FIX}/ai_needstest.md`, gate('01-fix-focus'));
  setPlan(root, { todos: FIX });
}

describe('`novadev totest --round` on a round a tester closed on a task branch', () => {
  test('before: sync keeps the closed round in totest/ and says the default branch will archive it', () => {
    const root = firstRoundClosedOnBranch();
    const sync = run(root, 'sync');
    expect(sync.code).toBe(0);
    expect(sync.stdout).toContain(`totest/${TASK} → archive/2026/totest/${TASK}/rev1-2026-11-20`);
    expect(exists(root, PLAN)).toBe(true);
    expect(exists(root, ROUND1)).toBe(false);
  });

  test('the queue on a task branch says who archives a closed round, and how the next one opens', () => {
    const root = firstRoundClosedOnBranch();
    const onBranch = run(root, 'totest').stdout;
    expect(onBranch).toContain(`✓ ${TASK}  — CLOSED (passed-with-followups), main archives it after the merge`);
    expect(onBranch).toContain('1 round(s) are closed — main archives them after the merge. To test fixes before it: `novadev totest --round <task>` opens the next round here.');
    // On the default branch the words are the old ones.
    git(root, 'checkout', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge', 'task-branch');
    const onMain = run(root, 'totest').stdout;
    expect(onMain).toContain(`✓ ${TASK}  — CLOSED (passed-with-followups), waiting for \`novadev sync\` to archive it`);
    expect(onMain).toContain('1 round(s) are closed — `novadev sync` archives them.');
  });

  test('it archives that round where the sweep would, with its results, and opens revision 2 from its plan', () => {
    const root = firstRoundClosedOnBranch();
    const out = run(root, 'totest', '--round', TASK);
    expect(out.stderr).toBe('');
    expect(out.code).toBe(0);
    expect(out.stdout).toContain(`archived the closed round first: totest/${TASK} → archive/2026/totest/${TASK}/rev1-2026-11-20`);
    expect(out.stdout).toContain(`revived totest/${TASK} from archive/2026/totest/${TASK}/rev1-2026-11-20 (rev 1 — passed-with-followups).`);
    expect(out.stdout).toContain(`totest/${TASK} is open at revision 2.`);

    // Round 1 is whole in the archive: the reviewed plan and every result.
    const archived = read(root, `${ROUND1}/test-plan.md`);
    expect(archived).toContain('status: reviewed');
    expect(archived).toContain('revision: 1');
    expect(archived).toContain('verdict: passed-with-followups');
    for (const n of [1, 2]) expect(read(root, `${ROUND1}/test-results/scenario-${n}.txt`)).toContain('pass — round one');

    // Round 2 is open, from the same plan, with nothing of round 1 left in its results.
    const open = read(root, PLAN);
    expect(open).toContain('status: awaiting-test');
    expect(open).toContain('revision: 2');
    expect(open).toMatch(/^todos: *$/m);
    expect(open).toMatch(/^verdict: *$/m);
    expect(open).toContain('## Scenario 2 — Step 2');
    expect(exists(root, `.novadev/totest/${TASK}/test-results/README.md`)).toBe(true);
    expect(exists(root, `.novadev/totest/${TASK}/test-results/scenario-1.txt`)).toBe(false);
  });

  test('a bare feature id names the task, and the new round is the tester\'s once the fix is gated on it', () => {
    const root = firstRoundClosedOnBranch();
    expect(run(root, 'totest', '--round', 'FEAT-0001').code).toBe(0);
    gateTheFix(root);
    const sync = run(root, 'sync');
    expect(sync.code).toBe(0);
    expect(sync.stdout).not.toContain('PROBLEMS');
    expect(sync.stdout).toContain(`totest/${TASK} — 2 scenario(s) to test for ${FIX}`);
    // The round that moved is not offered to the default branch a second time.
    expect(sync.stdout).not.toContain(`totest/${TASK} → archive/`);
    expect(run(root, 'sync', '--check').code).toBe(0);
    // The feature's tests.md knows both: the archived round and the open one.
    const tests = read(root, '.novadev/knowledge/features/FEAT-0001-shell/tests.md');
    expect(tests).toContain('rev1-2026-11-20');
    expect(run(root, 'totest', '--all').stdout).toContain(`✓ ${TASK} rev1-2026-11-20  — passed-with-followups`);
  });

  test('on the default branch too: a closed round sync has not archived yet is archived, not refused', () => {
    const root = firstRoundClosedOnBranch();
    git(root, 'checkout', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge', 'task-branch');
    const out = run(root, 'totest', '--round', TASK);
    expect(out.code).toBe(0);
    expect(out.stdout).toContain(`archived the closed round first: totest/${TASK} → archive/2026/totest/${TASK}/rev1-2026-11-20`);
    expect(read(root, PLAN)).toContain('revision: 2');
    gateTheFix(root);
    expect(run(root, 'sync').code).toBe(0);
  });

  test('a round with results nobody reviewed is still refused, and nothing moves', () => {
    const root = firstRoundOnBranch();
    results(root, 'not reviewed yet');
    const out = run(root, 'totest', '--round', TASK);
    expect(out.code).toBe(1);
    expect(out.stderr).toBe(
      `novadev: totest/${TASK} still holds unreviewed results (scenario-1.txt, scenario-2.txt).\n` +
        '  Its tester closes that round first (`/novadev-test`) — starting a new one now\n' +
        '  would bury testing already done.\n',
    );
    expect(read(root, PLAN)).toContain('revision: 1');
    expect(exists(root, `.novadev/totest/${TASK}/test-results/scenario-1.txt`)).toBe(true);
    expect(exists(root, '.novadev/archive')).toBe(false);
  });

  test('when the archive already holds a round of that name, it refuses and leaves the closed round alone', () => {
    const root = firstRoundClosedOnBranch();
    write(root, `${ROUND1}/test-plan.md`, 'another round of the same name\n');
    const out = run(root, 'totest', '--round', TASK);
    expect(out.code).toBe(1);
    expect(out.stderr).toContain(`archive already contains 2026/totest/${TASK}/rev1-2026-11-20`);
    expect(read(root, PLAN)).toContain('status: reviewed');
    expect(read(root, `${ROUND1}/test-plan.md`)).toBe('another round of the same name\n');
    expect(exists(root, `.novadev/totest/${TASK}/test-results/scenario-1.txt`)).toBe(true);
  });

  test('a round the default branch holds closed too is left to the default branch: refused, with the way to go on', () => {
    // Opened and closed on main, and committed there before any sync archived it; then a branch was cut.
    const root = project({ archiveGraceDays: 30 });
    feature(root, 'FEAT-0001', 'shell');
    todo(root, TODO, { 'ai_completed.md': record('01-shell') });
    git(root, 'init', '-q', '-b', 'main');
    openFirstRound(root);
    closeRound(root, TODO, '2026-11-20', 'round one');
    commitAll(root, 'round 1 closed on main, not synced');
    git(root, 'checkout', '-q', '-b', 'late-branch');

    const out = run(root, 'totest', '--round', TASK);
    expect(out.code).toBe(1);
    expect(out.stderr).toBe(
      `novadev: totest/${TASK} is closed on main too (rev 1, reviewed), and main archives it at its next \`novadev sync\` —\n` +
        '  archiving it on this branch as well would conflict at the merge.\n' +
        '  Run `novadev sync` on main, merge main into this branch, then run this again.\n',
    );
    expect(read(root, PLAN)).toContain('status: reviewed');
    expect(exists(root, ROUND1)).toBe(false);

    // Doing what it says: main archives, the branch takes the merge, and the round revives from the archive.
    git(root, 'checkout', '-q', 'main');
    expect(run(root, 'sync').code).toBe(0);
    commitAll(root, 'sync on main');
    git(root, 'checkout', '-q', 'late-branch');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge main', 'main');
    const again = run(root, 'totest', '--round', TASK);
    expect(again.code).toBe(0);
    expect(again.stdout).not.toContain('archived the closed round first');
    expect(again.stdout).toContain(`revived totest/${TASK} from archive/2026/totest/${TASK}/rev1-2026-11-20`);
    expect(read(root, PLAN)).toContain('revision: 2');
  });

  test('a round the owner skipped opens again clean: the new round does not say it was skipped', () => {
    const root = firstRoundOnBranch();
    write(root, 'skip.json', JSON.stringify({ taskId: TASK, scenarios: 'rest', by: 'human:filipp', reason: 'Not worth a walk.' }));
    expect(run(root, 'test-result', 'skip', 'skip.json').code).toBe(0);
    expect(read(root, PLAN)).toContain('skipped: 2');
    // The owner's skip closes the round and the gate together: nothing for sync to complain about.
    expect(run(root, 'sync', '--check').stdout).not.toContain('PROBLEMS');

    expect(run(root, 'totest', '--round', TASK).code).toBe(0);
    const open = read(root, PLAN);
    expect(open).toContain('revision: 2');
    expect(open).toMatch(/^skipped: *$/m);
    expect(open).toMatch(/^skipped-by: *$/m);
    expect(exists(root, `.novadev/totest/${TASK}/test-results/skipped.md`)).toBe(false);
    // The skipped round itself is in the archive as it was closed.
    const today = todayStamp();
    const skippedRound = `.novadev/archive/${today.slice(0, 4)}/totest/${TASK}/rev1-${today}`;
    expect(read(root, `${skippedRound}/test-plan.md`)).toContain('skipped: 2');
    expect(read(root, `${skippedRound}/test-results/skipped.md`)).toContain('**By:** human:filipp');
    expect(exists(root, `.novadev/todos/${TODO}/ai_testskipped.md`)).toBe(true);
  });
});

describe('the merge of a branch that opened a second round', () => {
  test('both rounds run and closed on the branch: after the merge the default branch is clean and holds both, with all results', () => {
    const root = firstRoundClosedOnBranch();
    expect(run(root, 'sync').code).toBe(0);
    commitAll(root, 'sync');

    expect(run(root, 'totest', '--round', TASK).code).toBe(0);
    gateTheFix(root);
    expect(run(root, 'sync').code).toBe(0);
    commitAll(root, 'round 2 opened for the fix');

    closeRound(root, FIX, '2026-11-22', 'round two');
    const closed = run(root, 'sync');
    expect(closed.code).toBe(0);
    expect(closed.stdout).toContain(`totest/${TASK} → archive/2026/totest/${TASK}/rev2-2026-11-22`);
    expect(exists(root, ROUND2)).toBe(false);
    expect(run(root, 'sync', '--check').code).toBe(0);
    commitAll(root, 'round 2 closed');

    git(root, 'checkout', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge task-branch', 'task-branch');
    const merged = run(root, 'sync');
    expect(merged.stdout).not.toContain('PROBLEMS');
    expect(merged.code).toBe(0);
    expect(merged.stdout).toContain(`totest/${TASK} → archive/2026/totest/${TASK}/rev2-2026-11-22`);
    expect(run(root, 'sync', '--check').code).toBe(0);

    expect(exists(root, `.novadev/totest/${TASK}`)).toBe(false);
    expect(read(root, `${ROUND1}/test-results/scenario-1.txt`)).toContain('pass — round one');
    expect(read(root, `${ROUND1}/test-plan.md`)).toContain('revision: 1');
    expect(read(root, `${ROUND2}/test-results/scenario-2.txt`)).toContain('pass — round two');
    expect(read(root, `${ROUND2}/test-plan.md`)).toContain('revision: 2');
    const tests = read(root, '.novadev/knowledge/features/FEAT-0001-shell/tests.md');
    expect(tests).toContain('rev1-2026-11-20');
    expect(tests).toContain('rev2-2026-11-22');
    for (const ref of [TODO, FIX]) expect(exists(root, `.novadev/todos/${ref}/ai_confirmed.md`)).toBe(true);
  });

  test('merged while the second round is still open: the default branch keeps the open round and its gate, with no problem', () => {
    const root = firstRoundClosedOnBranch();
    expect(run(root, 'totest', '--round', TASK).code).toBe(0);
    gateTheFix(root);
    expect(run(root, 'sync').code).toBe(0);
    commitAll(root, 'round 2 opened for the fix');

    git(root, 'checkout', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge task-branch', 'task-branch');
    const merged = run(root, 'sync');
    expect(merged.stdout).not.toContain('PROBLEMS');
    expect(merged.code).toBe(0);
    expect(merged.stdout).not.toContain('archived:');
    expect(merged.stdout).toContain(`totest/${TASK} — 2 scenario(s) to test for ${FIX}`);
    expect(read(root, PLAN)).toContain('revision: 2');
    expect(read(root, `${ROUND1}/test-results/scenario-2.txt`)).toContain('pass — round one');
    expect(exists(root, `.novadev/todos/${FIX}/ai_needstest.md`)).toBe(true);
  });
});

describe('a gate that names a closed round', () => {
  const problem = `✗ ${FIX}: **Test:** ${TASK} is a round that is closed already (reviewed, rev 1) — if this todo was tested in that round, close its gate (ai_confirmed.md); if it is new work, open a new round with \`novadev totest --round ${TASK}\` and list the todo in its "todos:"`;

  test('on the task branch it is a problem that says what to do, so `sync --check` fails before the merge', () => {
    const root = firstRoundClosedOnBranch();
    expect(run(root, 'sync').code).toBe(0);
    // The builder gates the fix on the round as it is — closed — without opening a new one.
    write(root, `.novadev/todos/${FIX}/ai_needstest.md`, gate('01-fix-focus'));
    const check = run(root, 'sync', '--check');
    expect(check.code).toBe(1);
    expect(check.stdout).toContain(problem);
    expect(run(root, 'doctor').stdout).toContain(problem);

    // Doing what it says clears it.
    expect(run(root, 'totest', '--round', TASK).code).toBe(0);
    setPlan(root, { todos: FIX });
    const sync = run(root, 'sync');
    expect(sync.stdout).not.toContain('PROBLEMS');
    expect(sync.code).toBe(0);
    expect(run(root, 'sync', '--check').code).toBe(0);
  });

  test('the tester\'s own close never passes through it: gate closed, plan reviewed, sync is clean on the branch', () => {
    const root = firstRoundOnBranch();
    closeRound(root, TODO, '2026-11-20', 'round one');
    const sync = run(root, 'sync');
    expect(sync.stdout).not.toContain('PROBLEMS');
    expect(sync.code).toBe(0);
  });

  test('on the default branch, once sync archived the round, the problem names the round in the archive and the way out', () => {
    const root = firstRoundClosedOnBranch();
    git(root, 'checkout', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge', 'task-branch');
    write(root, `.novadev/todos/${FIX}/ai_needstest.md`, gate('01-fix-focus'));
    const sync = run(root, 'sync');
    expect(sync.code).toBe(1);
    expect(sync.stdout).toContain(
      `✗ ${FIX}: **Test:** ${TASK} does not exist in totest/ — its last round (rev 1) is in the archive: open a new one with \`novadev totest --round ${TASK}\` and list the todo in its "todos:"`,
    );
    expect(run(root, 'totest', '--round', TASK).code).toBe(0);
    setPlan(root, { todos: FIX });
    expect(run(root, 'sync').code).toBe(0);
  });

  test('a gate on a task that never existed keeps the plain message', () => {
    const root = firstRoundOnBranch();
    write(root, `.novadev/todos/${TODO}/ai_needstest.md`, gate('01-shell').replace(TASK, 'FEAT-0001-nowhere'));
    setPlan(root, { todos: '' });
    const sync = run(root, 'sync');
    expect(sync.code).toBe(1);
    expect(sync.stdout).toContain(`✗ ${TODO}: **Test:** FEAT-0001-nowhere does not exist in totest/\n`);
  });
});

describe('a second round on a task branch, in the docs', () => {
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
  const playbook = readFileSync(join(REPO, 'templates/skills/novadev-work.md'), 'utf8');
  const testerPlaybook = readFileSync(join(REPO, 'templates/skills/novadev-test.md'), 'utf8');

  test('the work playbook says how a second round opens before the merge, and names the one archive move a task branch makes', () => {
    for (const text of [
      '**Tested on this branch, before the merge**',
      'archives that round where it is, on any branch',
      'A gate that names a closed round is a PROBLEM',
      '`novadev totest --round` is the one exception',
    ]) {
      expect(playbook).toContain(text);
    }
  });

  test('the tester\'s playbook, the README, the upgrade note and the CLI help say it', () => {
    expect(testerPlaybook).toContain('`novadev totest --round <task-id>` archives the round\nyou closed and opens the next one');
    expect(readme).toContain('**A second round before the merge.**');
    expect(readme.split('## Upgrading')[1]!.split('\n## ')[0]!).toContain('`novadev totest --round <task>` opens the\nnext round on a task branch');
    const help = run(tempDir(), 'help').stdout.replace(/\s+/g, ' ');
    expect(help).toContain('--round <task> opens a new round: from the archived one, or from a closed round still in totest/ (a task branch), which it archives first');
  });
});
