// The merge driver for knowledge concepts (`novadev-concept`): two branches that both recorded a
// change to one concept merge without a conflict on the stamps, and a real conflict still stops.
import { describe, expect, test } from 'bun:test';
import { chmodSync, existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { mergeConcept, resolveStamps } from '../src/concept-merge.ts';
import { CONCEPT_DRIVER_COMMAND, MERGE_RULES } from '../src/merge-rules.ts';
import { CLI, cleanEnv, git, project, read, run, tempDir, write } from './helpers.ts';

/** A concept with the given stamp lines and body paragraphs. */
function concept(stamps: string[], body: string[], extra: string[] = []): string {
  return ['---', 'type: Gotcha', 'title: A trap', 'description: When you touch it.', ...extra, ...stamps, '---', '', ...body, ''].join('\n');
}

const BODY = ['First.', '', 'Two.', '', 'Three.', '', 'Four.', '', 'Last.'];
const gen = (by: string, at: string) => `generated: { by: ${by}, at: ${at} }`;
const stale = (at: string) => `stale_after: ${at}`;

describe('resolveStamps', () => {
  test('settles only what both sides changed differently', () => {
    const base = concept([gen('claude-code/a', '2026-12-01T10:00:00+01:00')], BODY);
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00+01:00')], BODY);
    expect(resolveStamps(base, ours, base)).toEqual({});
    expect(resolveStamps(base, ours, ours)).toEqual({});
    const theirs = concept([gen('claude-code/b', '2026-12-03T09:00:00+01:00')], BODY);
    expect(resolveStamps(base, ours, theirs)).toEqual({ generated: '{ by: claude-code/b, at: 2026-12-03T09:00:00+01:00 }' });
    expect(resolveStamps(base, theirs, ours)).toEqual({ generated: '{ by: claude-code/b, at: 2026-12-03T09:00:00+01:00 }' });
  });

  test('the later moment wins, whatever the offsets say', () => {
    const base = concept([gen('claude-code/a', '2026-12-01T10:00:00+01:00')], BODY);
    // 10:30+01:00 is 09:30Z; 10:00Z is later.
    const ours = concept([gen('claude-code/a', '2026-12-02T10:30:00+01:00')], BODY);
    const theirs = concept([gen('claude-code/b', '2026-12-02T10:00:00Z')], BODY);
    expect(resolveStamps(base, ours, theirs).generated).toBe('{ by: claude-code/b, at: 2026-12-02T10:00:00Z }');
  });

  test('verified keeps every actor\'s newest check from both sides', () => {
    const v = (...events: Array<[string, string]>) => ['verified:', ...events.map(([by, at]) => `  - { by: ${by}, at: ${at} }`)].join('\n');
    const base = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), v(['claude-code/x', '2026-12-01T11:00:00Z'])], BODY);
    const ours = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), v(['claude-code/x', '2026-12-03T11:00:00Z'])], BODY);
    const theirs = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), v(['claude-code/x', '2026-12-02T11:00:00Z'], ['human:jo', '2026-12-02T12:00:00Z'])], BODY);
    expect(resolveStamps(base, ours, theirs).verified).toBe(
      '\n  - { by: claude-code/x, at: 2026-12-03T11:00:00Z }\n  - { by: human:jo, at: 2026-12-02T12:00:00Z }',
    );
  });

  test('stale_after: the later date; a removal stands only when its side deprecated the concept', () => {
    const base = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), stale('2027-03-01T10:00:00Z')], BODY);
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], BODY);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], BODY);
    expect(resolveStamps(base, ours, theirs).stale_after).toBe('2027-03-03T10:00:00Z');
    const deprecated = concept([gen('claude-code/b', '2026-12-03T10:00:00Z')], BODY, ['status: deprecated']);
    expect(resolveStamps(base, ours, deprecated).stale_after).toBeNull();
    const dropped = concept([gen('claude-code/b', '2026-12-03T10:00:00Z')], BODY);
    expect(resolveStamps(base, ours, dropped).stale_after).toBe('2027-03-02T10:00:00Z');
  });

  test('a stamp it cannot read is left to the text merge', () => {
    const base = concept([gen('claude-code/a', '2026-12-01T10:00:00Z')], BODY);
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z')], BODY);
    const theirs = concept(['generated: { by: claude-code/b, at: yesterday }'], BODY);
    expect(resolveStamps(base, ours, theirs)).toEqual({});
    expect(resolveStamps(base, ours, '---\ntitle: [broken\n---\n')).toEqual({});
  });
});

describe('mergeConcept', () => {
  const base = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), stale('2027-03-01T10:00:00Z')], BODY);

  test('both sides recorded a change in their own part of the body: clean, the later stamps, both changes', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], ['First, ours.', ...BODY.slice(1)]);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.']);
    const merged = mergeConcept(base, ours, theirs);
    expect(merged.conflicts).toBe(0);
    expect(merged.text).toBe(
      concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], ['First, ours.', ...BODY.slice(1, -1), 'Last, theirs.']),
    );
  });

  test('without the driver git stops on the stamps alone — the case it is for', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], ['First, ours.', ...BODY.slice(1)]);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.']);
    const dir = tempDir();
    write(dir, 'base.md', base);
    write(dir, 'ours.md', ours);
    write(dir, 'theirs.md', theirs);
    const plain = Bun.spawnSync({ cmd: ['git', 'merge-file', '-p', 'ours.md', 'base.md', 'theirs.md'], cwd: dir, stdout: 'pipe', stderr: 'pipe' });
    expect(plain.exitCode).toBe(1);
  });

  test('a real conflict in the body still stops, with markers only around it', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], [...BODY.slice(0, 4), 'Three, ours.', ...BODY.slice(5)]);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], [...BODY.slice(0, 4), 'Three, theirs.', ...BODY.slice(5)]);
    const merged = mergeConcept(base, ours, theirs, 7, { ours: 'HEAD', base: 'abc1234', theirs: 'feature' });
    expect(merged.conflicts).toBe(1);
    expect(merged.text).toContain('<<<<<<< HEAD\nThree, ours.\n=======\nThree, theirs.\n>>>>>>> feature\n');
    expect(merged.text.split('---\n')[1]).toBe(
      ['type: Gotcha', 'title: A trap', 'description: When you touch it.', gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z'), ''].join('\n'),
    );
    expect(merged.text).not.toContain('__novadev_merge_stamp__');
  });

  test('one side deprecated it, the other updated it: deprecated, no review date, the later generated', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z')], BODY, ['status: deprecated']);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.']);
    const merged = mergeConcept(base, ours, theirs);
    expect(merged.conflicts).toBe(0);
    expect(merged.text).toBe(concept([gen('claude-code/b', '2026-12-03T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.'], ['status: deprecated']));
  });

  test('both sides added the same concept with their own stamps: clean, the later', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], BODY);
    const theirs = concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], BODY);
    const merged = mergeConcept('', ours, theirs);
    expect(merged).toEqual({ text: theirs, conflicts: 0 });
  });

  test('a stamp only one side changed is git\'s: the driver changes nothing', () => {
    const ours = concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], ['First, ours.', ...BODY.slice(1)]);
    const theirs = concept([gen('claude-code/a', '2026-12-01T10:00:00Z'), stale('2027-03-01T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.']);
    const merged = mergeConcept(base, ours, theirs);
    expect(merged.conflicts).toBe(0);
    expect(merged.text).toBe(concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], ['First, ours.', ...BODY.slice(1, -1), 'Last, theirs.']));
  });

  test('CRLF files stay CRLF', () => {
    const crlf = (text: string) => text.replace(/\n/g, '\r\n');
    const ours = crlf(concept([gen('claude-code/a', '2026-12-02T10:00:00Z'), stale('2027-03-02T10:00:00Z')], ['First, ours.', ...BODY.slice(1)]));
    const theirs = crlf(concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], [...BODY.slice(0, -1), 'Last, theirs.']));
    const merged = mergeConcept(crlf(base), ours, theirs);
    expect(merged.conflicts).toBe(0);
    expect(merged.text).toBe(crlf(concept([gen('claude-code/b', '2026-12-03T10:00:00Z'), stale('2027-03-03T10:00:00Z')], ['First, ours.', ...BODY.slice(1, -1), 'Last, theirs.'])));
  });
});

// ---------------------------------------------------------------------------
// Through git: deploy defines the driver, a real merge runs it
// ---------------------------------------------------------------------------

/** A project in git on main, deployed (rules + drivers), committed. */
function deployedRepo(): string {
  // Review days for the wiki, so a recorded update stamps `stale_after` too.
  const root = project({ knowledge: { reviewDays: { wiki: 90, '*': 180 } } });
  git(root, 'init', '-q', '-b', 'main');
  expect(run(root, 'deploy').code).toBe(0);
  expect(run(root, 'sync').code).toBe(0);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'deployed');
  return root;
}

/** A PATH whose `novadev` is this checkout's CLI — what git finds when it runs the driver. */
function pathWithNovadev(): string {
  const bin = tempDir();
  write(bin, 'novadev', `#!/bin/sh\nexec "${process.execPath}" "${CLI}" "$@"\n`);
  chmodSync(join(bin, 'novadev'), 0o755);
  return [bin, ...(process.env.PATH ?? '').split(delimiter)].join(delimiter);
}

/** A PATH whose `novadev` is an older one: it knows no `merge-concept`, and any other call exits 0. */
function pathWithOlderNovadev(): string {
  const bin = tempDir();
  write(bin, 'novadev', '#!/bin/sh\ncase "$1" in knowledge|sync|status) exit 0;; esac\necho "novadev: unknown command \\"$1\\"" >&2\nexit 1\n');
  chmodSync(join(bin, 'novadev'), 0o755);
  return [bin, ...pathWithoutNovadev().split(delimiter)].join(delimiter);
}

/** A PATH with no `novadev` on it at all. */
function pathWithoutNovadev(): string {
  return (process.env.PATH ?? '').split(delimiter).filter((dir) => dir !== '' && !existsSync(join(dir, 'novadev'))).join(delimiter);
}

function gitWithPath(root: string, path: string, ...args: string[]): { code: number; stdout: string } {
  const result = Bun.spawnSync({
    cmd: ['git', '-c', 'user.email=novadev@example.invalid', '-c', 'user.name=novadev tests', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args],
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...cleanEnv(), PATH: path },
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString() + result.stderr.toString() };
}

/** On a new branch from main: change one line of the overview page and record the update. */
function updateOverview(root: string, branch: string, from: string, to: string): void {
  git(root, 'checkout', '-q', '-b', branch, 'main');
  write(root, '.novadev/knowledge/wiki/overview.md', read(root, '.novadev/knowledge/wiki/overview.md').replace(from, to));
  write(root, 'payload.json', JSON.stringify({ events: [{ path: 'wiki/overview.md', event: 'update', by: `claude-code/${branch}`, note: `${branch} changed it.` }] }));
  expect(run(root, 'knowledge', 'log', 'payload.json').code).toBe(0);
  expect(run(root, 'sync').code).toBe(0);
  git(root, 'add', '-A', '--', '.novadev');
  git(root, 'commit', '-q', '-m', `${branch}: overview`);
}

/** Two branches that both recorded an update of the overview page, in its first and its last line. */
function twoRecordedBranches(): string {
  const root = deployedRepo();
  write(root, '.novadev/knowledge/wiki/overview.md', read(root, '.novadev/knowledge/wiki/overview.md').replace('Hand-written text.\n', 'Top line.\n\nA.\n\nB.\n\nC.\n\nBottom line.\n'));
  write(root, 'payload.json', JSON.stringify({ events: [{ path: 'wiki/overview.md', event: 'update', by: 'claude-code/main', note: 'Five paragraphs.' }] }));
  expect(run(root, 'knowledge', 'log', 'payload.json').code).toBe(0);
  expect(run(root, 'sync').code).toBe(0);
  git(root, 'add', '-A', '--', '.novadev');
  git(root, 'commit', '-q', '-m', 'main: overview');
  Bun.sleepSync(1100);
  updateOverview(root, 'one', 'Top line.', 'Top line, from one.');
  Bun.sleepSync(1100);
  updateOverview(root, 'two', 'Bottom line.', 'Bottom line, from two.');
  return root;
}

describe('the driver through git', () => {
  test('deploy writes the concept rule first and defines both drivers', () => {
    const root = deployedRepo();
    expect(MERGE_RULES[0]).toBe('.novadev/knowledge/**/*.md merge=novadev-concept');
    const attributes = read(root, '.gitattributes');
    expect(attributes.indexOf('merge=novadev-concept')).toBeLessThan(attributes.indexOf('log.md merge=union'));
    expect(git(root, 'config', '--get', 'merge.novadev-concept.driver').stdout.trim()).toBe(CONCEPT_DRIVER_COMMAND);
    // Every concept goes to it; the log and the derived files keep their own rules (a later line wins).
    const check = git(root, 'check-attr', 'merge', '--', '.novadev/knowledge/wiki/overview.md', '.novadev/knowledge/log.md', '.novadev/knowledge/index.md', '.novadev/knowledge/wiki/index.md').stdout;
    expect(check).toContain('.novadev/knowledge/wiki/overview.md: merge: novadev-concept');
    expect(check).toContain('.novadev/knowledge/log.md: merge: union');
    expect(check).toContain('.novadev/knowledge/index.md: merge: novadev-derived');
    expect(check).toContain('.novadev/knowledge/wiki/index.md: merge: novadev-derived');
  });

  test('two branches that both recorded an update of one page merge cleanly: both changes, the later stamps, a clean sync', () => {
    const root = twoRecordedBranches();
    const path = pathWithNovadev();
    git(root, 'checkout', '-q', 'main');
    expect(gitWithPath(root, path, 'merge', '-q', '--no-edit', 'one').code).toBe(0);
    const merged = gitWithPath(root, path, 'merge', '--no-edit', 'two');
    expect(merged.stdout).not.toContain('CONFLICT');
    expect(merged.code).toBe(0);
    const page = read(root, '.novadev/knowledge/wiki/overview.md');
    expect(page).toContain('Top line, from one.');
    expect(page).toContain('Bottom line, from two.');
    expect(page).toMatch(/generated: \{ by: claude-code\/two, at: /);
    const two = git(root, 'show', 'two:.novadev/knowledge/wiki/overview.md').stdout;
    expect(page.match(/^stale_after: .*$/m)![0]).toBe(two.match(/^stale_after: .*$/m)![0]);
    expect(run(root, 'sync', '--after-merge').code).toBe(0);
    expect(run(root, 'sync', '--check').code).toBe(0);
  });

  test.each([
    ['without novadev on the PATH', pathWithoutNovadev],
    ['with an older novadev on the PATH', pathWithOlderNovadev],
  ])('%s git merges the text itself: a conflict with markers, never ours in silence', (_, pathOf) => {
    const root = twoRecordedBranches();
    const path = pathOf();
    git(root, 'checkout', '-q', 'main');
    expect(gitWithPath(root, path, 'merge', '-q', '--no-edit', 'one').code).toBe(0);
    const merged = gitWithPath(root, path, 'merge', '--no-edit', 'two');
    expect(merged.code).not.toBe(0);
    const page = read(root, '.novadev/knowledge/wiki/overview.md');
    expect(page).toContain('<<<<<<< HEAD');
    expect(page).toContain('>>>>>>> two');
    expect(page).toContain('Bottom line, from two.');
  });
});

describe('a branch made before the rule came', () => {
  /** Branch `one` gets an older block (no concept rule) in its own .gitattributes; then `two` is merged INTO it. */
  function mergeIntoOlderBranch(withCloneRules: boolean): { code: number; page: string } {
    const root = twoRecordedBranches();
    git(root, 'checkout', '-q', 'one');
    write(root, '.gitattributes', read(root, '.gitattributes').replace(`${MERGE_RULES[0]}\n`, ''));
    git(root, 'commit', '-q', '-am', 'one: the block of an older novadev');
    const info = git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir').stdout.trim() + '/info/attributes';
    expect(existsSync(info)).toBe(true);
    if (!withCloneRules) write(info, '', '# nothing of novadev\n');
    const merged = gitWithPath(root, pathWithNovadev(), 'merge', '--no-edit', 'two');
    return { code: merged.code, page: read(root, '.novadev/knowledge/wiki/overview.md') };
  }

  test('merges cleanly all the same: deploy wrote the rules into the clone\'s info/attributes, which every worktree reads', () => {
    const { code, page } = mergeIntoOlderBranch(true);
    expect(code).toBe(0);
    expect(page).toContain('Top line, from one.');
    expect(page).toContain('Bottom line, from two.');
    expect(page).toMatch(/generated: \{ by: claude-code\/two, at: /);
  });

  test('without them it is git\'s text merge, as before — the case the clone\'s copy is for', () => {
    const { code, page } = mergeIntoOlderBranch(false);
    expect(code).not.toBe(0);
    expect(page).toContain('<<<<<<< HEAD');
  });
});

describe('sync and the drivers', () => {
  test('a clone without the concept driver, or with an older block, gets a NEXT ACTION', () => {
    const root = deployedRepo();
    git(root, 'config', '--unset', 'merge.novadev-concept.driver');
    expect(run(root, 'sync').stdout).toContain('this clone does not define the merge driver "novadev-concept"');
    expect(run(root, 'deploy').stdout).toContain('git config merge.novadev-concept');
    write(root, '.gitattributes', read(root, '.gitattributes').replace(`${MERGE_RULES[0]}\n`, ''));
    expect(run(root, 'sync').stdout).toContain('the merge rules in .gitattributes are an older novadev\'s');
    run(root, 'deploy');
    expect(run(root, 'sync').stdout).not.toContain('merge rules');
  });

  test('deploy writes the block into the clone\'s info/attributes too, beside what is there; sync asks when it is gone', () => {
    const root = deployedRepo();
    const info = git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir').stdout.trim() + '/info/attributes';
    const text = read(info, '');
    for (const rule of MERGE_RULES) expect(text).toContain(`${rule}\n`);
    write(info, '', `*.bin binary\n`);
    expect(run(root, 'sync').stdout).toContain('this clone\'s info/attributes lacks novadev\'s merge rules');
    expect(run(root, 'deploy').stdout).toContain('info/attributes');
    expect(read(info, '').startsWith('*.bin binary\n\n# novadev:begin')).toBe(true);
    expect(run(root, 'deploy').stdout).not.toContain('info/attributes');
    expect(run(root, 'sync').stdout).not.toContain('info/attributes');
  });
});
