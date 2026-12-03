// The numbers a project hands out (numbers.ts): a new feature id, batch name and todo number is one past
// the highest in EVERY worktree and local branch of the clone, so parallel worktrees stop taking the same
// one; and `novadev sync` says when a number is held twice — two todos of one batch, a number of this
// branch that the default branch gave to something else (a problem), or one a sibling also took (told).
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { todayStamp } from '../src/lib.ts';
import { freeBatchName, freeFeatureId, freeTodoNumber, numberClashes, otherPlaces, sharedTodoNumbers } from '../src/numbers.ts';
import { commitAll, completed, exists, feature, git, project, run, tempDir, todo, write } from './helpers.ts';

const TODAY = todayStamp();
const BATCH = '2026-10-01_1';

function json(result: { stdout: string }): Record<string, any> {
  return JSON.parse(result.stdout);
}

/** A project in git on `main`, committed, with `count` worktrees on task/1, task/2 … beside it. */
function clone(count: number, prepare: (main: string) => void = () => {}): { main: string; wts: string[] } {
  const main = project();
  prepare(main);
  run(main, 'sync');
  git(main, 'init', '-q', '-b', 'main');
  commitAll(main);
  const wts: string[] = [];
  for (let i = 1; i <= count; i++) {
    const wt = join(tempDir(), `wt${i}`);
    git(main, 'worktree', 'add', '-q', '-b', `task/${i}`, wt);
    wts.push(wt);
  }
  return { main, wts };
}

/** File one todo from `root`; the ref it got. */
function file(root: string, slug: string, ...options: string[]): string {
  write(root, 'filing.json', JSON.stringify({ parts: [{ slug, title: slug, request: `Do ${slug}.` }] }));
  const result = run(root, 'file-todo', 'file', 'filing.json', ...options);
  expect(result.code).toBe(0);
  return json(result).filed[0].ref;
}

/** Add a feature the way a session does, commit it, and bring the derived files along. */
function commitFeature(root: string, id: string, slug: string): void {
  feature(root, id, slug);
  run(root, 'sync');
  commitAll(root, `${id}-${slug}`);
}

describe('the next free number looks at the whole clone', () => {
  test('three worktrees made from one commit each get a feature id of their own, and the main checkout the next', () => {
    const { main, wts } = clone(3);
    const made = wts.map((wt, index) => run(wt, 'features', '--new', ['alpha', 'beta', 'gamma'][index]!).stdout.split('\n')[0]);
    // Nothing is committed in any of them: the folder on disk is what the others see.
    expect(made).toEqual([
      'created .novadev/knowledge/features/FEAT-0001-alpha/feature.md',
      'created .novadev/knowledge/features/FEAT-0002-beta/feature.md',
      'created .novadev/knowledge/features/FEAT-0003-gamma/feature.md',
    ]);
    expect(run(main, 'features', '--new', 'delta').stdout).toContain('FEAT-0004-delta');
  });

  test('a branch that no worktree has checked out counts too', () => {
    const { main } = clone(0);
    git(main, 'checkout', '-q', '-b', 'parked');
    commitFeature(main, 'FEAT-0001', 'parked-work');
    git(main, 'checkout', '-q', 'main');
    expect(exists(main, '.novadev/knowledge/features/FEAT-0001-parked-work')).toBe(false);
    expect(freeFeatureId(main)).toBe('FEAT-0002');
    expect(run(main, 'features', '--new', 'next').stdout).toContain('FEAT-0002-next');
  });

  test('a worktree whose folder was deleted does not hide its branch: git answers for it', () => {
    const { main, wts } = clone(1);
    commitFeature(wts[0]!, 'FEAT-0001', 'in-a');
    // Deleted by hand, without `git worktree prune`: git still lists the worktree and its branch.
    Bun.spawnSync({ cmd: ['rm', '-rf', wts[0]!] });
    expect(freeFeatureId(main)).toBe('FEAT-0002');
    expect(run(main, 'features', '--new', 'next').stdout).toContain('FEAT-0002-next');
  });

  test('a deleted worktree that was on a detached HEAD has no branch to answer for it: its commit does', () => {
    const { main } = clone(0);
    const wt = join(tempDir(), 'detached');
    git(main, 'worktree', 'add', '-q', '--detach', wt, 'main');
    commitFeature(wt, 'FEAT-0001', 'in-detached');
    Bun.spawnSync({ cmd: ['rm', '-rf', wt] });
    expect(freeFeatureId(main)).toBe('FEAT-0002');
    expect(run(main, 'features', '--new', 'next').stdout).toContain('FEAT-0002-next');
  });

  test('two worktrees that file on the same day open different batches, and `novadev new` the one after', () => {
    const { main, wts } = clone(2);
    expect(file(wts[0]!, 'alpha-work')).toBe(`${TODAY}_1/01-alpha-work`);
    expect(file(wts[1]!, 'beta-work')).toBe(`${TODAY}_2/01-beta-work`);
    expect(json(run(wts[0]!, 'file-todo', 'plan', '--new-batch'))).toEqual({ batch: `${TODAY}_3`, reused: false, nextNumber: 1 });
    expect(run(main, 'new', 'gamma-work').stdout).toContain(`created .novadev/todos/${TODAY}_3/`);
    expect(freeBatchName(main, TODAY)).toBe(`${TODAY}_4`);
  });

  test('two worktrees that file into one batch they share get different todo numbers', () => {
    const { main, wts } = clone(0);
    expect(file(main, 'first')).toBe(`${TODAY}_1/01-first`);
    commitAll(main, 'the batch both will file into');
    for (const name of ['a', 'b']) {
      const wt = join(tempDir(), name);
      git(main, 'worktree', 'add', '-q', '-b', `task/${name}`, wt);
      wts.push(wt);
    }
    expect(json(run(wts[0]!, 'file-todo', 'plan'))).toEqual({ batch: `${TODAY}_1`, reused: true, nextNumber: 2 });
    expect(file(wts[0]!, 'second')).toBe(`${TODAY}_1/02-second`);
    expect(file(wts[1]!, 'third')).toBe(`${TODAY}_1/03-third`);
    expect(freeTodoNumber(main, `${TODAY}_1`)).toBe(4);
  });

  test('the number is one past the highest, not a count: a gap in a batch is never filled with a number that is taken', () => {
    const root = project();
    file(root, 'one');
    file(root, 'two');
    file(root, 'three');
    Bun.spawnSync({ cmd: ['rm', '-rf', join(root, '.novadev', 'todos', `${TODAY}_1`, '02-two')] });
    // Two folders are left, 01 and 03: counting them would give 03 again.
    expect(file(root, 'four')).toBe(`${TODAY}_1/04-four`);
  });

  test('a project below its repository top sees the same folder in the other worktrees', () => {
    const top = tempDir();
    const app = project();
    git(top, 'init', '-q', '-b', 'main');
    Bun.spawnSync({ cmd: ['cp', '-a', `${app}/.`, join(top, 'app')] });
    commitAll(top);
    const wt = join(tempDir(), 'wt');
    git(top, 'worktree', 'add', '-q', '-b', 'task/a', wt);
    expect(run(join(wt, 'app'), 'features', '--new', 'alpha').stdout).toContain('FEAT-0001-alpha');
    expect(otherPlaces(join(top, 'app')).map((place) => place.features)).toEqual([['FEAT-0001-alpha']]);
    expect(run(join(top, 'app'), 'features', '--new', 'beta').stdout).toContain('FEAT-0002-beta');
    // … and on a branch nobody has checked out: git answers with paths below the project, not below the top.
    git(top, 'checkout', '-q', '-b', 'parked');
    todo(join(top, 'app'), '2026-10-01_7/04-parked');
    feature(join(top, 'app'), 'FEAT-0009', 'parked');
    commitAll(top, 'parked');
    git(top, 'checkout', '-q', 'main');
    const parked = otherPlaces(join(top, 'app')).find((place) => place.where === 'on branch parked')!;
    expect(parked.features).toEqual(['FEAT-0002-beta', 'FEAT-0009-parked']);
    expect([...parked.batches]).toEqual([['2026-10-01_7', ['04-parked']]]);
    expect(freeTodoNumber(join(top, 'app'), '2026-10-01_7')).toBe(5);
  });

  test('outside git a project numbers as it always did: by its own checkout', () => {
    const root = project();
    expect(otherPlaces(root)).toEqual([]);
    expect(run(root, 'features', '--new', 'alpha').stdout).toContain('FEAT-0001-alpha');
    expect(run(root, 'features', '--new', 'beta').stdout).toContain('FEAT-0002-beta');
    expect(file(root, 'one')).toBe(`${TODAY}_1/01-one`);
    expect(file(root, 'two')).toBe(`${TODAY}_1/02-two`);
  });
});

describe('two todos with one number in a batch', () => {
  test('`novadev sync` lists them as a NEXT ACTION with the command that cures it, and still passes', () => {
    const root = project();
    todo(root, `${BATCH}/01-alpha-work`);
    todo(root, `${BATCH}/01-beta-work`);
    todo(root, `${BATCH}/02-other`);
    expect(sharedTodoNumbers(join(root, '.novadev'))).toEqual([{ batch: BATCH, number: '01', todos: ['01-alpha-work', '01-beta-work'] }]);
    const line = `→ todos/${BATCH}: 01-alpha-work and 01-beta-work share the number 01, so "${BATCH}/01" names 2 todos — give one a number of its own: \`novadev renumber todo ${BATCH}/01-beta-work\``;
    const sync = run(root, 'sync');
    expect(sync.stdout).toContain(line);
    expect(sync.code).toBe(0);
    expect(run(root, 'sync', '--check').code).toBe(0);
    expect(run(root, 'doctor').stdout).toContain(`todos/${BATCH}: 01-alpha-work and 01-beta-work share the number 01`);
  });

  test('two that are both on the default branch are told there, not in every branch that carries them', () => {
    const { main, wts } = clone(1, (root) => {
      todo(root, `${BATCH}/01-alpha-work`);
      todo(root, `${BATCH}/01-beta-work`);
    });
    expect(run(main, 'sync', '--check').stdout).toContain('01-alpha-work and 01-beta-work share the number 01');
    expect(run(wts[0]!, 'sync', '--check').stdout).not.toContain('share the number');
    // One the branch made itself is the branch's to cure — and against the default branch that is a problem.
    todo(wts[0]!, `${BATCH}/01-gamma-work`);
    const mine = run(wts[0]!, 'sync', '--check');
    expect(mine.code).toBe(1);
    expect(mine.stdout).toContain(`✗ todos/${BATCH}/01-gamma-work: "${BATCH}/01" is 01-alpha-work on the default branch main`);
    expect(mine.stdout).not.toContain('share the number');
  });

  test('a finished batch is history: it is left alone', () => {
    const root = project();
    todo(root, `${BATCH}/01-alpha-work`, { 'ai_completed.md': completed('01-alpha-work') });
    todo(root, `${BATCH}/01-beta-work`, { 'ai_completed.md': completed('01-beta-work') });
    run(root, 'sync');
    expect(exists(root, `.novadev/todos/${BATCH}/completed.md`)).toBe(true);
    expect(run(root, 'sync').stdout).not.toContain('share the number');
  });
});

describe('a number of this branch that the default branch gave to something else', () => {
  test('a feature id: a PROBLEM on the task branch, so the gate fails before the merge — and nothing on the default branch', () => {
    const { main, wts } = clone(1);
    const wt = wts[0]!;
    commitFeature(wt, 'FEAT-0001', 'beta');
    expect(run(wt, 'sync', '--check').code).toBe(0);
    // Somebody else's branch landed first (another clone, or a worktree that is gone): main has its own FEAT-0001.
    commitFeature(main, 'FEAT-0001', 'alpha');

    const check = run(wt, 'sync', '--check');
    expect(check.code).toBe(1);
    expect(check.stdout).toContain(
      '✗ knowledge/features/FEAT-0001-beta: FEAT-0001 is FEAT-0001-alpha on the default branch main — the merge would leave one number with two owners. ' +
        'Renumber yours on this branch, before the merge: `novadev renumber feature FEAT-0001-beta` (`novadev renumber clashes` does every one)',
    );
    expect(run(wt, 'doctor').code).toBe(1);
    const onMain = run(main, 'sync', '--check');
    expect(onMain.code).toBe(0);
    expect(onMain.stdout).not.toContain('FEAT-0001-beta');
  });

  test('a batch made on both sides is told once, as a batch; a number taken twice in a batch both have, as a todo', () => {
    const { main, wts } = clone(1, (root) => todo(root, `${BATCH}/01-shared`));
    const wt = wts[0]!;
    todo(wt, `${BATCH}/02-mine`);
    todo(wt, '2026-10-02_1/01-beta-work');
    todo(wt, '2026-10-02_1/02-beta-more');
    commitAll(wt, 'the branch files');
    todo(main, `${BATCH}/02-theirs`);
    todo(main, '2026-10-02_1/01-alpha-work');
    commitAll(main, 'main files');

    const clashes = numberClashes(wt).map((clash) => ({ kind: clash.kind, mine: clash.mine, theirs: clash.theirs, onDefault: clash.place.isDefault }));
    expect(clashes).toEqual([
      { kind: 'todo', mine: `${BATCH}/02-mine`, theirs: `${BATCH}/02-theirs`, onDefault: true },
      { kind: 'batch', mine: '2026-10-02_1', theirs: '2026-10-02_1', onDefault: true },
    ]);
    const check = run(wt, 'sync', '--check');
    expect(check.code).toBe(1);
    expect(check.stdout).toContain(
      `✗ todos/${BATCH}/02-mine: "${BATCH}/02" is 02-theirs on the default branch main — the merge would leave one number with two owners. ` +
        `Renumber yours on this branch, before the merge: \`novadev renumber todo ${BATCH}/02-mine\` (\`novadev renumber clashes\` does every one)`,
    );
    expect(check.stdout).toContain(
      '✗ todos/2026-10-02_1: there is another batch of this name on the default branch main (01-alpha-work) — the merge would leave one name with two batches. ' +
        'Renumber yours on this branch, before the merge: `novadev renumber batch 2026-10-02_1` (`novadev renumber clashes` does every one)',
    );
  });

  test('a folder one side renamed is not a clash: the number was there when the two parted', () => {
    const { main, wts } = clone(1, (root) => {
      feature(root, 'FEAT-0001', 'old-name');
      todo(root, `${BATCH}/01-old-name`);
    });
    git(main, 'mv', '.novadev/knowledge/features/FEAT-0001-old-name', '.novadev/knowledge/features/FEAT-0001-new-name');
    git(main, 'mv', `.novadev/todos/${BATCH}/01-old-name`, `.novadev/todos/${BATCH}/01-new-name`);
    commitAll(main, 'renamed on main');
    expect(numberClashes(wts[0]!)).toEqual([]);
  });

  test('merging the default branch into the task branch does not hide the clash: the gate still fails, and `renumber clashes` still cures it', () => {
    const { main, wts } = clone(1);
    const wt = wts[0]!;
    commitFeature(wt, 'FEAT-0001', 'beta');
    todo(wt, '2026-10-02_1/01-beta-work', { 'ai_completed.md': completed('01-beta-work') });
    commitAll(wt, 'beta');
    commitFeature(main, 'FEAT-0001', 'alpha');
    todo(main, '2026-10-02_1/01-alpha-work', { 'ai_completed.md': completed('01-alpha-work') });
    commitAll(main, 'alpha');
    expect(run(wt, 'sync', '--check').code).toBe(1);
    // What `novadev worktree sync` and `novadev worktree merge` do first: the default branch comes into the branch.
    // (The fixture has no merge rules for derived files: this side of an index is kept, sync rewrites it.)
    git(wt, 'merge', '-q', '--no-edit', '-X', 'ours', 'main');
    expect(numberClashes(wt).map((clash) => [clash.kind, clash.mine, clash.theirs, clash.place.where])).toEqual([
      ['feature', 'FEAT-0001-beta', 'FEAT-0001-alpha', 'on the default branch main'],
      ['todo', '2026-10-02_1/01-beta-work', '2026-10-02_1/01-alpha-work', 'on the default branch main'],
    ]);
    const check = run(wt, 'sync', '--check');
    expect(check.code).toBe(1);
    expect(check.stdout).toContain('✗ knowledge/features/FEAT-0001-beta: FEAT-0001 is FEAT-0001-alpha on the default branch main');
    expect(check.stdout).toContain('✗ todos/2026-10-02_1/01-beta-work: "2026-10-02_1/01" is 01-alpha-work on the default branch main');
    // One line per number: the same two todos are not also listed as "share the number", and the feature
    // is not said a second time by the older "duplicate id" line, which does not know whose it is.
    expect(check.stdout).not.toContain('share the number');
    expect(check.stdout).not.toContain('duplicate id');
    expect(check.stdout).toContain('sync --check: ✗ 2 problem(s)');
    expect(run(wt, 'doctor').stdout).not.toContain('duplicate id');

    const cured = JSON.parse(run(wt, 'renumber', 'clashes', '--by', 'claude-code/test').stdout);
    expect(cured.renumbered.map((r: { from: string; to: string }) => [r.from, r.to])).toEqual([
      ['FEAT-0001-beta', 'FEAT-0002-beta'],
      ['2026-10-02_1/01-beta-work', '2026-10-02_1/02-beta-work'],
    ]);
    run(wt, 'sync');
    commitAll(wt, 'renumbered');
    const after = run(wt, 'sync', '--check');
    expect(after.stdout).not.toContain('duplicate id');
    expect(after.stdout).not.toContain('on the default branch main');
    expect(numberClashes(wt)).toEqual([]);
  });

  test('a batch the default branch has ARCHIVED: what this branch added to it is a problem before the default branch is merged in and after, and is cured after', () => {
    const { main, wts } = clone(1, (root) => todo(root, '2026-10-02_1/01-old', { 'ai_completed.md': completed('01-old') }));
    const wt = wts[0]!;
    todo(wt, '2026-10-02_1/02-mine', { 'ai_completed.md': completed('02-mine') });
    run(wt, 'sync');
    commitAll(wt, 'a todo added to the batch');
    // What `novadev sync` does on the default branch once the batch is due.
    Bun.spawnSync({ cmd: ['mkdir', '-p', join(main, '.novadev/archive/2026/todos')] });
    git(main, 'mv', '.novadev/todos/2026-10-02_1', '.novadev/archive/2026/todos/2026-10-02_1');
    run(main, 'sync');
    commitAll(main, 'archived');

    // Before the merge: the todos the default branch archived are still in todos/ here. Its merge moves them.
    const before = run(wt, 'sync', '--check');
    expect(before.code).toBe(1);
    expect(before.stdout).toContain(
      '✗ todos/2026-10-02_1: on the default branch main this batch is archived, and 02-mine was added to it here — a batch does not come back from the archive, so the merge would leave one name with two batches. ' +
        'Merge the default branch in first (`novadev worktree sync`, or `git merge main` and `novadev sync --after-merge`): it archives the rest here too. Then give what is left a name of its own: `novadev renumber batch 2026-10-02_1`\n',
    );
    const early = JSON.parse(run(wt, 'renumber', 'clashes').stdout);
    expect(early.renumbered).toEqual([]);
    expect(early.left).toEqual([
      'batch 2026-10-02_1: not renumbered — 2026-10-02_1 was in todos/ where this branch left the default branch, and on the default branch main it has been archived since; this checkout still has its todos in todos/ (01-old). ' +
        'Merge the default branch in first (`novadev worktree sync`, or `git merge main` and `novadev sync --after-merge`): it moves them here too. Then renumber the batch: it will hold only what this branch added (02-mine).',
    ]);

    // After it — what `novadev worktree merge` checks: both batches of the name are in this checkout, and it is STILL a problem.
    git(wt, 'merge', '-q', '--no-edit', '-X', 'ours', 'main');
    run(wt, 'sync');
    commitAll(wt, 'the default branch merged in');
    expect(exists(wt, '.novadev/todos/2026-10-02_1/02-mine/ai_completed.md')).toBe(true);
    expect(exists(wt, '.novadev/archive/2026/todos/2026-10-02_1/01-old/ai_completed.md')).toBe(true);
    const after = run(wt, 'sync', '--check');
    expect(after.code).toBe(1);
    expect(after.stdout).toContain(
      '✗ todos/2026-10-02_1: there is another batch of this name on the default branch main, in its archive (01-old) — the merge would leave one name with two batches. ' +
        'Renumber yours on this branch, before the merge: `novadev renumber batch 2026-10-02_1` (`novadev renumber clashes` does every one)\n',
    );

    const cured = JSON.parse(run(wt, 'renumber', 'clashes').stdout);
    expect(cured.renumbered.map((r: { kind: string; from: string; to: string }) => [r.kind, r.from, r.to])).toEqual([['batch', '2026-10-02_1', '2026-10-02_2']]);
    expect(exists(wt, '.novadev/todos/2026-10-02_2/02-mine/ai_completed.md')).toBe(true);
    expect(exists(wt, '.novadev/todos/2026-10-02_1')).toBe(false);
    expect(exists(wt, '.novadev/archive/2026/todos/2026-10-02_1/01-old/ai_completed.md')).toBe(true);
    run(wt, 'sync');
    commitAll(wt, 'renumbered');
    expect(run(wt, 'sync', '--check').code).toBe(0);
    expect(numberClashes(wt)).toEqual([]);
    // A worktree that only still carries the batch — it added nothing — has nothing to cure: the merge archives it there.
    const stale = join(tempDir(), 'stale');
    git(main, 'worktree', 'add', '-q', '-b', 'task/stale', stale, 'main~1');
    expect(numberClashes(stale)).toEqual([]);
  });

  test('a branch that already merged the default branch has nothing left to say', () => {
    const { main, wts } = clone(1);
    commitFeature(main, 'FEAT-0001', 'alpha');
    git(wts[0]!, 'merge', '-q', 'main');
    commitFeature(wts[0]!, 'FEAT-0002', 'beta');
    expect(numberClashes(wts[0]!)).toEqual([]);
    expect(run(wts[0]!, 'sync', '--check').code).toBe(0);
  });
});

describe('a number a sibling worktree also took', () => {
  test('a sibling that only carries what the default branch has is not a second owner: the clash is told once', () => {
    const { main, wts } = clone(1, (root) => todo(root, `${BATCH}/01-shared`));
    const wt = wts[0]!;
    commitFeature(wt, 'FEAT-0001', 'beta');
    todo(wt, `${BATCH}/02-mine`);
    commitAll(wt, 'the branch');
    commitFeature(main, 'FEAT-0001', 'alpha');
    todo(main, `${BATCH}/02-theirs`);
    commitAll(main, 'main');
    // Three more worktrees and a parked branch, all made from main as it is now: each has main's folders.
    for (const name of ['x', 'y', 'z']) git(main, 'worktree', 'add', '-q', '-b', `task/${name}`, join(tempDir(), name));
    git(main, 'branch', 'parked');
    const clashes = numberClashes(wt);
    expect(clashes.map((clash) => [clash.kind, clash.mine, clash.place.where])).toEqual([
      ['feature', 'FEAT-0001-beta', 'on the default branch main'],
      ['todo', `${BATCH}/02-mine`, 'on the default branch main'],
    ]);
    const check = run(wt, 'sync', '--check');
    expect(check.stdout.split('\n').filter((line) => line.includes('FEAT-0001-beta: FEAT-0001 is'))).toHaveLength(1);
    expect(check.stdout).not.toContain('one of the two must be renumbered');
  });


  test('both are told as a NEXT ACTION — one of the two renumbers — and neither gate fails', () => {
    const { wts } = clone(2);
    // Made by hand, as two clones would make them: novadev itself no longer gives both the same id.
    commitFeature(wts[0]!, 'FEAT-0001', 'alpha');
    commitFeature(wts[1]!, 'FEAT-0001', 'beta');
    const first = run(wts[0]!, 'sync', '--check');
    expect(first.code).toBe(0);
    expect(first.stdout).toContain(
      `→ knowledge/features/FEAT-0001-alpha: FEAT-0001 is FEAT-0001-beta in worktree ${wts[1]!} (branch task/2) — one of the two must be renumbered before both are merged: \`novadev renumber feature FEAT-0001-alpha\` here, or the same there`,
    );
    const second = run(wts[1]!, 'sync', '--check');
    expect(second.code).toBe(0);
    expect(second.stdout).toContain(`→ knowledge/features/FEAT-0001-beta: FEAT-0001 is FEAT-0001-alpha in worktree ${wts[0]!} (branch task/1)`);
  });
});

describe('what this branch added is asked of where it left the default branch, not of folder names (round rev 4)', () => {
  /** What `novadev sync` does on the default branch once a batch is due: it moves it to the archive. */
  function archive(root: string, batch: string): void {
    Bun.spawnSync({ cmd: ['mkdir', '-p', join(root, '.novadev/archive/2026/todos')] });
    git(root, 'mv', `.novadev/todos/${batch}`, `.novadev/archive/2026/todos/${batch}`);
    run(root, 'sync');
    commitAll(root, `archived ${batch}`);
  }
  const SAME = '2026-10-02_1';

  test('a batch of the same name whose only todo has a FOLDER name the archived one has too is still a problem — before the merge and after; `doctor` says it once', () => {
    // beta is made before the batch exists on main: it never had it.
    const { main, wts } = clone(1);
    const beta = wts[0]!;
    todo(main, `${SAME}/01-open-thing`, { 'ai_completed.md': completed('01-open-thing') });
    todo(main, `${SAME}/02-alpha-work`, { 'ai_completed.md': completed('02-alpha-work') });
    run(main, 'sync');
    commitAll(main, 'a batch');
    archive(main, SAME);
    // Another session filed the same brief under the same name: one folder name, two todos.
    todo(beta, `${SAME}/02-alpha-work`, { 'ai_completed.md': completed('02-alpha-work') });
    run(beta, 'sync');
    commitAll(beta, 'the same brief');
    const line =
      `✗ todos/${SAME}: there is another batch of this name on the default branch main, in its archive (01-open-thing, 02-alpha-work) — the merge would leave one name with two batches. ` +
      `Renumber yours on this branch, before the merge: \`novadev renumber batch ${SAME}\` (\`novadev renumber clashes\` does every one)\n`;
    const before = run(beta, 'sync', '--check');
    expect(before.code).toBe(1);
    expect(before.stdout).toContain(line);

    // Merged by hand, as `novadev worktree merge` would merge it: both batches of the name in one checkout — still the problem, and no "merge first" any more.
    git(beta, 'merge', '-q', '--no-edit', '-X', 'ours', 'main');
    run(beta, 'sync');
    commitAll(beta, 'the default branch merged in');
    expect(exists(beta, `.novadev/archive/2026/todos/${SAME}/02-alpha-work`)).toBe(true);
    const after = run(beta, 'sync', '--check');
    expect(after.code).toBe(1);
    expect(after.stdout).toContain(line);
    expect(after.stdout).not.toContain('Merge the default branch in first');
    const doctor = run(beta, 'doctor');
    expect(doctor.stdout).toContain(line.slice(2, -1));
    expect(doctor.stdout).not.toContain('already exists — this name is taken');

    // The cure renames beta's batch, and not one byte of the archived batch changes.
    const cured = json(run(beta, 'renumber', 'clashes'));
    expect(cured.renumbered.map((r: { from: string; to: string }) => [r.from, r.to])).toEqual([[SAME, '2026-10-02_2']]);
    expect(git(beta, 'status', '--porcelain', '--', '.novadev/archive').stdout).toBe('');
    run(beta, 'sync');
    commitAll(beta, 'renumbered');
    expect(run(beta, 'sync', '--check').code).toBe(0);
  });

  test('a file this branch added to a todo the default branch archived: the line says git will stop on it, and what to do', () => {
    const { main, wts } = clone(1, (root) => todo(root, `${SAME}/01-old`, { 'ai_completed.md': completed('01-old') }));
    const wt = wts[0]!;
    write(wt, `.novadev/todos/${SAME}/01-old/notes.md`, 'A note added on the branch.\n');
    todo(wt, `${SAME}/02-mine`, { 'ai_completed.md': completed('02-mine') });
    run(wt, 'sync');
    commitAll(wt, 'a note and a todo');
    archive(main, SAME);
    const check = run(wt, 'sync', '--check');
    expect(check.code).toBe(1);
    expect(check.stdout).toContain(
      `✗ todos/${SAME}: on the default branch main this batch is archived, and 02-mine was added to it here — a batch does not come back from the archive, so the merge would leave one name with two batches. ` +
        'Merge the default branch in first (`novadev worktree sync`, or `git merge main` and `novadev sync --after-merge`): it archives the rest here too. ' +
        `This branch added a file to a todo the default branch archived (.novadev/todos/${SAME}/01-old/notes.md): git stops on it in that merge ("CONFLICT (file location)") — move it into the same todo in the archive, then commit the merge. ` +
        `Then give what is left a name of its own: \`novadev renumber batch ${SAME}\`\n`,
    );
  });

  test('a worktree that added nothing is no clash after the default branch renumbers a todo, renames a batch, or archives one it changed', () => {
    // (1) Two todos were merged with one number; main cures it with its own NEXT ACTION.
    {
      const { main, wts } = clone(1, (root) => {
        todo(root, `${BATCH}/02-second-thing`);
        todo(root, `${BATCH}/02-twin-thing`);
      });
      const w = wts[0]!;
      expect(json(run(main, 'renumber', 'todo', `${BATCH}/02-twin-thing`)).renumbered[0].to).toBe(`${BATCH}/03-twin-thing`);
      run(main, 'sync');
      commitAll(main, 'renumbered');
      const check = run(w, 'sync', '--check');
      expect(check.code).toBe(0);
      expect(check.stdout).not.toContain('✗');
      expect(check.stdout).not.toContain('share the number');
      expect(numberClashes(w)).toEqual([]);
      expect(json(run(w, 'renumber', 'clashes'))).toEqual({ renumbered: [], nothing: 'No number of this branch is taken by something else on the default branch.' });
      // Renumbered here it would get a third number: refused, and the answer says what cures it.
      expect(json(run(w, 'renumber', 'todo', `${BATCH}/02-twin-thing`))).toEqual({
        error:
          `${BATCH}/02-twin-thing was there under this name where this branch left the default branch, and on the default branch main it has been renumbered, renamed, archived or removed since: it is not this branch's to renumber, and renumbered here it would get a third name. ` +
          'Merge the default branch in (`novadev worktree sync`, or `git merge main` and `novadev sync --after-merge`): git moves it here too.',
      });
      git(w, 'merge', '-q', '--no-edit', 'main');
      expect(exists(w, `.novadev/todos/${BATCH}/03-twin-thing`)).toBe(true);
      expect(exists(w, `.novadev/todos/${BATCH}/02-twin-thing`)).toBe(false);
    }
    // (2) main renumbers a todo of a batch, then archives the batch.
    {
      const { main, wts } = clone(1, (root) => {
        todo(root, `${SAME}/01-a`, { 'ai_completed.md': completed('01-a') });
        todo(root, `${SAME}/02-b`, { 'ai_completed.md': completed('02-b') });
      });
      expect(run(main, 'renumber', 'todo', `${SAME}/02-b`, '--to', '05').code).toBe(0);
      run(main, 'sync');
      commitAll(main, 'renumbered');
      archive(main, SAME);
      expect(run(wts[0]!, 'sync', '--check').stdout).not.toContain('✗');
      expect(numberClashes(wts[0]!)).toEqual([]);
    }
    // (3) main has a batch in todos/ and one of the same name in its archive, and cures it with `novadev renumber batch`.
    {
      const { main, wts } = clone(1, (root) => {
        write(root, `.novadev/archive/2026/todos/${SAME}/01-old/prompt.md`, '# prompt — old\n\nDone long ago.\n');
        todo(root, `${SAME}/01-new`);
      });
      const w = wts[0]!;
      expect(json(run(main, 'renumber', 'batch', SAME)).renumbered[0].to).toBe('2026-10-02_2');
      run(main, 'sync');
      commitAll(main, 'renamed');
      expect(run(w, 'sync', '--check').stdout).not.toContain('✗');
      expect(numberClashes(w)).toEqual([]);
      expect(json(run(w, 'renumber', 'batch', SAME))).toEqual({
        error:
          `${SAME} was in todos/ where this branch left the default branch, and on the default branch main it has been renamed or removed since; this checkout still has its todos in todos/ (01-new). ` +
          'Merge the default branch in first (`novadev worktree sync`, or `git merge main` and `novadev sync --after-merge`): it moves them here too. Nothing of it was added on this branch: after that merge there is nothing to renumber.',
      });
    }
  });
});
