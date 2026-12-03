// `novadev renumber feature|batch|todo|clashes` (renumber.ts): a number held twice gets another one, the
// folders move, and every reference under .novadev/ follows — records, test tasks and their archived rounds,
// "do after" links, the knowledge log, wiki pages — while a number with two owners in one checkout is
// rewritten only where it is certain, and the rest is listed, untouched. `--dry-run` changes nothing.
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { WIKI, commitAll, completed, exists, feature, git, project, read, readJson, run, tempDir, todo, wikiPage, write } from './helpers.ts';

const AGENT = 'claude-code/test';
const BATCH = '2026-10-01_1';
const USAGE =
  'usage: novadev renumber feature <FEAT-NNNN-slug> [--to <FEAT-MMMM>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber batch <YYYY-MM-DD_N> [--to <YYYY-MM-DD_M>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber todo <batch>/<NN-slug> [--to <NN>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber clashes [--by <actor>] [--dry-run]';
const SYNC_NEXT = 'Run `novadev sync`: it rewrites the derived files (work.md, tests.md, the indexes, completed.md).';
const readNext = (from: string, to: string) =>
  `Read the lines under "read": knowledge pages that named ${from} and now name ${to}. A page may have meant something else by it (an old id, an example): put that line back.`;
const recordNext = (path: string) =>
  `Record the renumbering: \`novadev knowledge log\` with { "path": "${path}", "event": "update", "note": "…why…" } — or pass \`--by <actor>\` and this command records it. A page that only mentions the number needs no entry.`;

function json(result: { stdout: string }): Record<string, any> {
  return JSON.parse(result.stdout);
}

/** Everything git sees as changed or new, so a test can say "nothing was touched". */
function dirty(root: string): string {
  return git(root, 'status', '--porcelain').stdout;
}

const record = (slug: string, featureId: string, more = '') => `# ai_completed — ${slug}\n\n**Date:** 2026-10-01\n**Feature:** ${featureId}\n\n## What I did\nThe work.\n${more}`;

/** A project with one feature, FEAT-0001-beta, that is written everywhere a feature id can be written. */
function withBeta(): string {
  const root = project();
  feature(root, 'FEAT-0001', 'beta');
  feature(root, 'FEAT-0002', 'needs-beta');
  write(root, '.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md', read(root, '.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md').replace('depends-on: []', 'depends-on: [FEAT-0001]'));
  todo(root, `${BATCH}/01-build`, { 'ai_completed.md': record('build', 'FEAT-0001', 'Built FEAT-0001; FEAT-00011 and XFEAT-0001 are not it.\n') });
  write(root, '.novadev/archive/2026/todos/2026-09-01_1/01-old/ai_completed.md', record('old', 'FEAT-0001, FEAT-0002'));
  wikiPage(root, 'glossary.md', '# Glossary\n\nThe beta thing is FEAT-0001: see [its page](../features/FEAT-0001-beta/feature.md).\n');
  // Its test task, open, and one archived round of it.
  expect(run(root, 'totest', '--new', 'FEAT-0001', '--todos', `${BATCH}/01-build`, '--scope', 'beta works').code).toBe(0);
  write(root, `.novadev/todos/${BATCH}/01-build/ai_needstest.md`, `# ai_needstest — build\n\n**Date:** 2026-10-01\n**Test:** FEAT-0001-beta\n**Feature:** FEAT-0001\n**Built by:** ${AGENT}\n`);
  write(root, '.novadev/archive/2026/totest/FEAT-0001-beta/rev1-2026-09-02/test-plan.md', '---\nid: FEAT-0001-beta\nstatus: reviewed\nrevision: 1\n---\n\n# Test plan — FEAT-0001-beta\n');
  run(root, 'sync');
  return root;
}

describe('renumber feature — the id has one owner here', () => {
  test('the folder, the id, the test task and its archived rounds move, and every mention follows', () => {
    const root = withBeta();
    const answer = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta'));
    const result = answer.renumbered[0];
    // The next id nobody holds: FEAT-0002 is taken by the other feature.
    expect(result).toMatchObject({ kind: 'feature', from: 'FEAT-0001-beta', to: 'FEAT-0003-beta', unsure: [] });
    expect(result.moved).toEqual([
      { from: '.novadev/knowledge/features/FEAT-0001-beta', to: '.novadev/knowledge/features/FEAT-0003-beta' },
      { from: '.novadev/totest/FEAT-0001-beta', to: '.novadev/totest/FEAT-0003-beta' },
      { from: '.novadev/archive/2026/totest/FEAT-0001-beta', to: '.novadev/archive/2026/totest/FEAT-0003-beta' },
    ]);
    for (const move of result.moved) {
      expect(exists(root, move.from)).toBe(false);
      expect(exists(root, move.to)).toBe(true);
    }
    const own = read(root, '.novadev/knowledge/features/FEAT-0003-beta/feature.md');
    expect(own).toContain('id: FEAT-0003\n');
    expect(own).toContain('# FEAT-0003 — beta');
    expect(read(root, '.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md')).toContain('depends-on: [FEAT-0003]');
    // A record names it in a field and in prose; a longer number and a longer word are other things.
    const built = read(root, `.novadev/todos/${BATCH}/01-build/ai_completed.md`);
    expect(built).toContain('**Feature:** FEAT-0003\n');
    expect(built).toContain('Built FEAT-0003; FEAT-00011 and XFEAT-0001 are not it.');
    expect(read(root, '.novadev/archive/2026/todos/2026-09-01_1/01-old/ai_completed.md')).toContain('**Feature:** FEAT-0003, FEAT-0002');
    expect(read(root, `.novadev/todos/${BATCH}/01-build/ai_needstest.md`)).toContain('**Test:** FEAT-0003-beta\n**Feature:** FEAT-0003\n');
    expect(read(root, '.novadev/totest/FEAT-0003-beta/test-plan.md')).toContain('id: FEAT-0003-beta');
    expect(read(root, '.novadev/archive/2026/totest/FEAT-0003-beta/rev1-2026-09-02/test-plan.md')).toContain('id: FEAT-0003-beta');
    expect(read(root, `${WIKI}/glossary.md`)).toContain('The beta thing is FEAT-0003: see [its page](../features/FEAT-0003-beta/feature.md).');
    // Nothing is left that says the old number.
    const left = Bun.spawnSync({ cmd: ['grep', '-rlE', '(^|[^A-Za-z0-9])FEAT-0001([^0-9]|$)', join(root, '.novadev')] }).stdout.toString();
    expect(left).toBe('');
    expect(result.next).toEqual([recordNext('features/FEAT-0003-beta/feature.md'), SYNC_NEXT, readNext('FEAT-0001', 'FEAT-0003')]);
    // The lines of other knowledge pages that changed, for somebody to read: nothing here can tell what a page meant.
    expect(result.read).toEqual([
      { path: '.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md', line: 12, text: 'depends-on: [FEAT-0003]' },
      { path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: 'The beta thing is FEAT-0003: see [its page](../features/FEAT-0003-beta/feature.md).' },
    ]);
    // The tree is whole again after sync: no broken link, no feature that is "gone".
    const sync = run(root, 'sync');
    expect(sync.stdout).not.toContain('PROBLEMS');
    expect(sync.code).toBe(0);
  });

  test('--dry-run answers the same plan and changes nothing', () => {
    const root = withBeta();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    const answer = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--dry-run'));
    expect(answer.dryRun).toBe(true);
    expect(answer.note).toBe('Nothing was changed: this is what would change.');
    expect(answer.renumbered[0]).toMatchObject({ from: 'FEAT-0001-beta', to: 'FEAT-0003-beta' });
    expect(answer.renumbered[0].rewritten.map((file: { path: string }) => file.path)).toContain('.novadev/knowledge/features/FEAT-0003-beta/feature.md');
    expect(dirty(root)).toBe('');
    // … and the real run says what the dry run said.
    const real = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta'));
    expect(real.renumbered[0].rewritten).toEqual(answer.renumbered[0].rewritten);
    expect(real.renumbered[0].moved).toEqual(answer.renumbered[0].moved);
  });

  test('--to names the id; an id that is taken — here, in another worktree, on a branch — is refused, and nothing changes', () => {
    const root = withBeta();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    const wt = join(tempDir(), 'wt');
    git(root, 'worktree', 'add', '-q', '-b', 'task/a', wt);
    feature(wt, 'FEAT-0007', 'theirs');
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--to', 'FEAT-0002'))).toEqual({
      error: 'FEAT-0002 is taken here: FEAT-0002-needs-beta. Leave --to out, and novadev takes the next free id.',
    });
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--to', 'FEAT-0007'))).toEqual({
      error: `FEAT-0007 is taken in worktree ${wt} (branch task/a): FEAT-0007-theirs. Leave --to out, and novadev takes the next free id.`,
    });
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--to', 'seven')).error).toBe('--to must be a feature id like FEAT-0007 — not "seven".');
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0009-nobody')).error).toBe('No feature "FEAT-0009-nobody" in knowledge/features/ — name it by its folder, like FEAT-0007-magic-link.');
    expect(dirty(root)).toBe('');
    // Without --to the free id is past the other worktree's too; the bare id names the feature when one has it.
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001')).renumbered[0].to).toBe('FEAT-0008-beta');
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0008-beta', '--to', 'FEAT-0040')).renumbered[0].to).toBe('FEAT-0040-beta');
  });

  test('`novadev sync` asks for the log entry of the renumbering, and never calls the feature deleted', () => {
    const root = withBeta();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    run(root, 'renumber', 'feature', 'FEAT-0001-beta');
    const owed = '→ knowledge/features/FEAT-0003-beta/feature.md was renumbered since the last commit (it was FEAT-0001-beta) — record it: `novadev knowledge log`, event "update", with a note that says why';
    const before = run(root, 'sync');
    expect(before.stdout).toContain(owed);
    expect(before.stdout).not.toContain('was deleted since the last commit');
    // The pages that only mention the number changed by nobody's hand: no entry is asked of them.
    expect(before.stdout).not.toContain('changed since the last commit');
    write(root, 'log.json', JSON.stringify({ events: [{ path: 'features/FEAT-0003-beta/feature.md', event: 'update', by: AGENT, note: 'Renumbered from FEAT-0001 to FEAT-0003: main took FEAT-0001.' }] }));
    expect(run(root, 'knowledge', 'log', 'log.json').code).toBe(0);
    expect(run(root, 'sync').stdout).not.toContain('was renumbered since the last commit');
  });

  test('--by records the renumbering on the feature; a page that only mentions the number keeps its stamps, and `novadev sync` asks nothing', () => {
    const root = withBeta();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    // A name that is no actor is refused before anything moves.
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--by', 'somebody')).error).toStartWith('"somebody" is not an actor');
    expect(dirty(root)).toBe('');
    const stamps = (path: string) => read(root, path).split('\n').filter((line) => /^(generated|stale_after|verified):/.test(line)).join('\n');
    const glossaryBefore = stamps(`${WIKI}/glossary.md`);
    const otherBefore = stamps('.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md');
    const result = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--by', AGENT)).renumbered[0];
    expect(result.recorded).toEqual(['features/FEAT-0003-beta/feature.md']);
    expect(result.next).toEqual([SYNC_NEXT, readNext('FEAT-0001', 'FEAT-0003')]);
    const log = read(root, '.novadev/knowledge/log.md');
    expect(log).toContain('(features/FEAT-0003-beta/feature.md) — Renumbered: FEAT-0001-beta is now FEAT-0003-beta (`novadev renumber feature`). (claude-code/test)');
    // Nobody re-read the glossary or the other feature: who wrote them and when they are due stay as they were.
    expect(log).not.toContain('(wiki/glossary.md)');
    expect(stamps(`${WIKI}/glossary.md`)).toBe(glossaryBefore);
    expect(stamps('.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md')).toBe(otherBefore);
    expect(read(root, `${WIKI}/glossary.md`)).toContain('The beta thing is FEAT-0003');
    const sync = run(root, 'sync');
    expect(sync.stdout).not.toContain('since the last commit');
    expect(sync.code).toBe(0);
    // A dry run with --by records nothing.
    commitAll(root, 'renumbered');
    json(run(root, 'renumber', 'feature', 'FEAT-0003-beta', '--by', AGENT, '--dry-run'));
    expect(dirty(root)).toBe('');
  });

  test('"read" names every changed page: the limit of 40 is spent page by page, and a page says how many more of its lines changed', () => {
    const root = withBeta();
    const page = '.novadev/knowledge/features/FEAT-0002-needs-beta/feature.md';
    write(root, page, `${read(root, page)}${Array.from({ length: 45 }, (_, row) => `- row ${row + 1}: covered by FEAT-0001.\n`).join('')}`);
    const listed: { path: string; line: number; text: string }[] = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta', '--dry-run')).renumbered[0].read;
    // 46 lines of the feature page changed (its depends-on line and the 45 rows) and one of the glossary: both pages are named.
    const ofPage = listed.filter((line) => line.path === page);
    expect(ofPage.length).toBe(40);
    expect(ofPage[39]).toEqual({ path: page, line: 0, text: '… and 7 more changed line(s) in this page' });
    expect(listed.filter((line) => line.path !== page)).toEqual([
      { path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: 'The beta thing is FEAT-0003: see [its page](../features/FEAT-0003-beta/feature.md).' },
    ]);
  });

  test('a tracked file outside .novadev/ that names the old id is listed, and not touched', () => {
    const root = withBeta();
    write(root, 'src/beta.ts', '// FEAT-0001: the beta thing\n');
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    const result = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta')).renumbered[0];
    expect(result.outside).toEqual(['src/beta.ts']);
    expect(result.next).toContain('Files outside .novadev/ name FEAT-0001 too (under "outside"): novadev did not touch them — read them.');
    expect(read(root, 'src/beta.ts')).toBe('// FEAT-0001: the beta thing\n');
  });
});

describe('renumber feature — two features carry the id (the clash was merged)', () => {
  /** FEAT-0001-alpha and FEAT-0001-beta in one checkout, each with a todo; one record names the bare id only. */
  function merged(): string {
    const root = project();
    feature(root, 'FEAT-0001', 'alpha');
    feature(root, 'FEAT-0001', 'beta');
    write(root, '.novadev/knowledge/features/FEAT-0001-beta/feature.md', `${read(root, '.novadev/knowledge/features/FEAT-0001-beta/feature.md')}\n## Progress\n\n- 2026-10-01 — built (\`${BATCH}/02-beta-work\`); not to be confused with \`${BATCH}/01-alpha-work\`\n`);
    todo(root, `${BATCH}/01-alpha-work`, { 'ai_completed.md': record('alpha-work', 'FEAT-0001') });
    todo(root, `${BATCH}/02-beta-work`, { 'ai_completed.md': record('beta-work', 'FEAT-0001', 'Not FEAT-0001-alpha: that one is another feature.\n') });
    todo(root, `${BATCH}/03-beta-gated`, { 'ai_completed.md': record('beta-gated', 'FEAT-0001'), 'ai_needstest.md': '# ai_needstest\n\n**Test:** FEAT-0001-beta\n**Feature:** FEAT-0001\n' });
    todo(root, `${BATCH}/04-whose`, { 'ai_completed.md': record('whose', 'FEAT-0001', 'See FEAT-0001-beta too.\n') });
    return root;
  }

  test('only what certainly is this feature is rewritten; every other bare mention is listed and left as it is', () => {
    const root = merged();
    const result = json(run(root, 'renumber', 'feature', 'FEAT-0001-beta')).renumbered[0];
    expect(result.to).toBe('FEAT-0002-beta');
    // Its own file, and the todo whose gate names its test task.
    expect(read(root, '.novadev/knowledge/features/FEAT-0002-beta/feature.md')).toContain('id: FEAT-0002\n');
    // A todo its feature.md merely names is not certain — the page also names what it must not be confused with.
    expect(read(root, `.novadev/todos/${BATCH}/02-beta-work/ai_completed.md`)).toContain('**Feature:** FEAT-0001\n');
    expect(read(root, `.novadev/todos/${BATCH}/02-beta-work/ai_completed.md`)).toContain('Not FEAT-0001-alpha: that one is another feature.');
    expect(read(root, `.novadev/todos/${BATCH}/03-beta-gated/ai_needstest.md`)).toBe('# ai_needstest\n\n**Test:** FEAT-0002-beta\n**Feature:** FEAT-0002\n');
    // The other feature and its todo are untouched.
    expect(read(root, '.novadev/knowledge/features/FEAT-0001-alpha/feature.md')).toContain('id: FEAT-0001\n');
    expect(read(root, `.novadev/todos/${BATCH}/01-alpha-work/ai_completed.md`)).toContain('**Feature:** FEAT-0001\n');
    // A record nothing ties to either: its folder name follows (that names this feature), its bare id does not.
    const whose = read(root, `.novadev/todos/${BATCH}/04-whose/ai_completed.md`);
    expect(whose).toContain('**Feature:** FEAT-0001\n');
    expect(whose).toContain('See FEAT-0002-beta too.');
    expect(result.unsure).toEqual([
      { path: `.novadev/todos/${BATCH}/01-alpha-work/ai_completed.md`, line: 4, text: '**Feature:** FEAT-0001' },
      { path: `.novadev/todos/${BATCH}/02-beta-work/ai_completed.md`, line: 4, text: '**Feature:** FEAT-0001' },
      { path: `.novadev/todos/${BATCH}/04-whose/ai_completed.md`, line: 4, text: '**Feature:** FEAT-0001' },
    ]);
    expect(result.next).toContain('Read the lines under "unsure": each names FEAT-0001 where novadev could not tell which feature is meant (FEAT-0001-alpha has that id too). Change the ones that mean FEAT-0002-beta.');
  });

  test('`novadev sync` says the two features in one line that names a command', () => {
    const root = merged();
    expect(run(root, 'sync').stdout).toContain(
      '✗ knowledge/features/FEAT-0001-beta: duplicate id FEAT-0001 (also FEAT-0001-alpha) — one of the two takes another id: `novadev renumber feature FEAT-0001-beta`\n',
    );
  });

  test('the bare id names two features: it is refused, with both', () => {
    const root = merged();
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001'))).toEqual({ error: 'FEAT-0001 is 2 features here: FEAT-0001-alpha, FEAT-0001-beta. Name the one to renumber by its folder.' });
  });
});

describe('renumber batch', () => {
  function withBatch(): string {
    const root = project();
    feature(root, 'FEAT-0001', 'beta');
    todo(root, `${BATCH}/01-build`, { 'ai_completed.md': record('build', 'FEAT-0001', `Follows ${BATCH}/02-more; the batch ${BATCH} is beta's.\n`) });
    todo(root, `${BATCH}/02-more`);
    todo(root, '2026-10-01_2/01-later');
    write(root, '.novadev/todos/2026-10-01_2/01-later/todo.json', JSON.stringify({ after: [`${BATCH}/02-more`] }, null, 2) + '\n');
    todo(root, '2026-10-01_10/01-tenth', { 'ai_completed.md': completed('tenth') });
    write(root, '.novadev/archive/2026/todos/2026-10-01_11/01-archived/ai_completed.md', completed('archived'));
    wikiPage(root, 'glossary.md', `# Glossary\n\nThe first one was ${BATCH}/01-build (todo:${BATCH}/01-build); 2026-10-01_10 and ${BATCH}0 are others.\n`);
    return root;
  }

  test('the folder moves to the next name of its day nobody holds, and every reference follows', () => {
    const root = withBatch();
    const result = json(run(root, 'renumber', 'batch', BATCH)).renumbered[0];
    // _2 and _10 are in todos/, _11 is archived: the next free one is _12.
    expect(result).toMatchObject({ kind: 'batch', from: BATCH, to: '2026-10-01_12', unsure: [], moved: [{ from: `.novadev/todos/${BATCH}`, to: '.novadev/todos/2026-10-01_12' }] });
    expect(exists(root, `.novadev/todos/${BATCH}`)).toBe(false);
    expect(read(root, '.novadev/todos/2026-10-01_12/01-build/ai_completed.md')).toContain("Follows 2026-10-01_12/02-more; the batch 2026-10-01_12 is beta's.");
    expect(readJson(root, '.novadev/todos/2026-10-01_2/01-later/todo.json').after).toEqual(['2026-10-01_12/02-more']);
    // A longer number is another batch.
    expect(read(root, `${WIKI}/glossary.md`)).toContain(`The first one was 2026-10-01_12/01-build (todo:2026-10-01_12/01-build); 2026-10-01_10 and ${BATCH}0 are others.`);
    expect(exists(root, '.novadev/todos/2026-10-01_10/01-tenth/ai_completed.md')).toBe(true);
    // A knowledge page that named the batch was changed: a batch answers "read" as a feature does.
    expect(result.read).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: `The first one was 2026-10-01_12/01-build (todo:2026-10-01_12/01-build); 2026-10-01_10 and ${BATCH}0 are others.` }]);
    expect(result.next).toEqual([
      SYNC_NEXT,
      `Read the lines under "read": knowledge pages that named ${BATCH} and now name 2026-10-01_12. A page may have meant something else by it (a batch of another project, an example): put that line back.`,
    ]);
    expect(run(root, 'sync').code).toBe(0);
  });

  test('a batch in todos/ whose name the archive also has: only what certainly is the one in todos/ follows, and the archived batch is not touched', () => {
    const root = project();
    const archived = '.novadev/archive/2026/todos/2026-10-01_1/01-old/ai_completed.md';
    write(root, archived, `${completed('01-old')}\nThis was ${BATCH}/01-old, in batch ${BATCH}.\n`);
    todo(root, `${BATCH}/01-new`, { 'ai_completed.md': `${completed('01-new')}\nThis is ${BATCH}/01-new of batch ${BATCH}; it follows ${BATCH}/01-old.\n` });
    todo(root, `${BATCH}/02-more`);
    wikiPage(root, 'glossary.md', `# Glossary\n\nSee ${BATCH}/01-old, ${BATCH}/01-new, ${BATCH}/02, ${BATCH}/01 and ${BATCH}.\n`);
    const before = read(root, archived);

    const result = json(run(root, 'renumber', 'batch', BATCH)).renumbered[0];
    expect(result).toMatchObject({ kind: 'batch', from: BATCH, to: '2026-10-01_2', moved: [{ from: `.novadev/todos/${BATCH}`, to: '.novadev/todos/2026-10-01_2' }] });
    expect(read(root, archived)).toBe(before);
    // Its own record: the name is its own — but a ref to a todo of the ARCHIVED batch stays.
    expect(read(root, '.novadev/todos/2026-10-01_2/01-new/ai_completed.md')).toContain(`This is 2026-10-01_2/01-new of batch 2026-10-01_2; it follows ${BATCH}/01-old.`);
    // Elsewhere: the full ref of its todo and the short ref of a number only it has follow; "01" is in both batches, and the bare name could mean either.
    const line = `See ${BATCH}/01-old, 2026-10-01_2/01-new, 2026-10-01_2/02, ${BATCH}/01 and ${BATCH}.`;
    expect(read(root, `${WIKI}/glossary.md`)).toContain(line);
    expect(result.unsure).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: line }]);
    expect(result.read).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: line }]);
    expect(result.next).toEqual([
      SYNC_NEXT,
      `Read the lines under "unsure": each names ${BATCH} where novadev could not tell which batch is meant (the archive has a batch of this name too). Change the ones that mean 2026-10-01_2.`,
      `Read the lines under "read": knowledge pages that named ${BATCH} and now name 2026-10-01_2. A page may have meant something else by it (a batch of another project, an example): put that line back.`,
    ]);
    expect(run(root, 'doctor').stdout).not.toContain('this name is taken');
  });

  test('a todo folder name BOTH batches have: its full ref follows inside the batch in todos/ only — the archived batch keeps every byte, and a ref elsewhere is listed', () => {
    const root = project();
    const archived = '.novadev/archive/2026/todos/2026-10-01_1/02-alpha-work/ai_completed.md';
    write(root, archived, `${completed('02-alpha-work')}\nSee ${BATCH}, ${BATCH}/02-alpha-work and ${BATCH}/01-open-thing.\n`);
    write(root, '.novadev/archive/2026/todos/2026-10-01_1/01-open-thing/prompt.md', '# prompt\n\nDone.\n');
    todo(root, `${BATCH}/02-alpha-work`, { 'ai_completed.md': `${completed('02-alpha-work')}\nThis is ${BATCH}/02-alpha-work.\n` });
    todo(root, '2026-10-05_1/01-other', { 'notes.md': `Follows ${BATCH}/02-alpha-work.\n` });
    const before = read(root, archived);

    const result = json(run(root, 'renumber', 'batch', BATCH)).renumbered[0];
    expect(result.to).toBe('2026-10-01_2');
    expect(read(root, archived)).toBe(before);
    expect(result.rewritten.map((file: { path: string }) => file.path)).toEqual(['.novadev/todos/2026-10-01_2/02-alpha-work/ai_completed.md', '.novadev/todos/2026-10-01_2/02-alpha-work/prompt.md']);
    expect(read(root, '.novadev/todos/2026-10-01_2/02-alpha-work/ai_completed.md')).toContain('This is 2026-10-01_2/02-alpha-work.');
    // Elsewhere the full ref could mean either batch's todo: left as it is, and listed.
    expect(read(root, '.novadev/todos/2026-10-05_1/01-other/notes.md')).toBe(`Follows ${BATCH}/02-alpha-work.\n`);
    expect(result.unsure).toEqual([{ path: '.novadev/todos/2026-10-05_1/01-other/notes.md', line: 1, text: `Follows ${BATCH}/02-alpha-work.` }]);
  });

  test('`novadev doctor` names the command for a batch whose name the archive already has', () => {
    const root = project();
    write(root, '.novadev/archive/2026/todos/2026-10-01_1/01-old/ai_completed.md', completed('01-old'));
    todo(root, `${BATCH}/01-new`);
    expect(run(root, 'doctor').stdout).toContain(
      `✗ todos/${BATCH}: archive/2026/todos/${BATCH} already exists — this name is taken. Give the batch in todos/ a name of its own: \`novadev renumber batch ${BATCH}\` (the next free one is 2026-10-01_2; it moves the folder and what refers to it)\n`,
    );
  });

  test('a name that is taken, an archived batch and a word that is no batch are refused', () => {
    const root = withBatch();
    expect(json(run(root, 'renumber', 'batch', BATCH, '--to', '2026-10-01_2')).error).toBe('2026-10-01_2 is taken here (todos/ or the archive). Leave --to out, and novadev takes the next free name of that day.');
    expect(json(run(root, 'renumber', 'batch', BATCH, '--to', '2026-10-01_11')).error).toBe('2026-10-01_11 is taken here (todos/ or the archive). Leave --to out, and novadev takes the next free name of that day.');
    expect(json(run(root, 'renumber', 'batch', '2026-10-01_11')).error).toBe('2026-10-01_11 is archived: an archived batch keeps its name. Renumber the batch that is still in todos/.');
    expect(json(run(root, 'renumber', 'batch', '2026-10-09_1')).error).toBe('No batch 2026-10-09_1 in todos/.');
    expect(json(run(root, 'renumber', 'batch', 'first')).error).toBe('"first" is not a batch name (YYYY-MM-DD_N).');
    expect(exists(root, `.novadev/todos/${BATCH}/01-build`)).toBe(true);
    // --to may name another day: the batch is then that day's.
    expect(json(run(root, 'renumber', 'batch', BATCH, '--to', '2026-10-03_1')).renumbered[0].to).toBe('2026-10-03_1');
  });

  test('a batch another place shares is one batch: it is not renamed here, and the answer says what to renumber', () => {
    const root = withBatch();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    const wt = join(tempDir(), 'wt');
    git(root, 'worktree', 'add', '-q', '-b', 'task/a', wt);
    todo(wt, `${BATCH}/03-mine`);
    expect(json(run(wt, 'renumber', 'batch', BATCH))).toEqual({
      error: `${BATCH} is also on the default branch main, with the same todos (01-build, 02-more): it is one batch, and renaming it here would split it. Renumber the todo that clashes instead: \`novadev renumber todo ${BATCH}/<folder>\`.`,
    });
    expect(exists(wt, `.novadev/todos/${BATCH}/03-mine`)).toBe(true);
    // A batch only this checkout has is its own to rename.
    todo(wt, '2026-10-05_1/01-own');
    expect(json(run(wt, 'renumber', 'batch', '2026-10-05_1')).renumbered[0].to).toBe('2026-10-05_2');
  });

  test('the lock this worktree holds follows the batch: the work goes on under the new name', () => {
    const root = withBatch();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    expect(run(root, 'work', 'start', `${BATCH}/02-more`, '--agent', AGENT).code).toBe(0);
    expect(json(run(root, 'renumber', 'batch', BATCH)).renumbered[0].to).toBe('2026-10-01_12');
    expect(exists(root, '.novadev/todos/2026-10-01_12/02-more/working.md')).toBe(true);
    const status = json(run(root, 'status', '--json'));
    expect(JSON.stringify(status)).toContain('2026-10-01_12/02-more');
    expect(JSON.stringify(status)).not.toContain(`${BATCH}/02-more`);
    // The registry of the clone names the lock by its new batch, and nothing by the old one.
    const locks = Bun.spawnSync({ cmd: ['ls', join(root, '.git', 'novadev', 'locks')] }).stdout.toString().trim().split('\n');
    expect(locks).toEqual(['2026-10-01_12.02-more.json']);
    expect(json(run(root, 'work', 'stop', '2026-10-01_12/02-more')).state).toBe('released');
  });
});

describe('renumber todo', () => {
  function withTodos(): string {
    const root = project();
    todo(root, `${BATCH}/01-alpha-work`);
    todo(root, `${BATCH}/02-beta-work`, { 'ai_progress.md': `# ai_progress — beta-work\n\n**Date:** 2026-10-01\n**Feature:** none — test fixture\n\n## Placement\nnothing new placed\n\nContinues after ${BATCH}/01-alpha-work; this is ${BATCH}/02, folder 02-beta-work.\n` });
    todo(root, `${BATCH}/03-gamma`);
    write(root, `.novadev/todos/${BATCH}/03-gamma/todo.json`, JSON.stringify({ after: [`${BATCH}/02-beta-work`] }, null, 2) + '\n');
    todo(root, '2026-10-02_1/02-beta-work');
    wikiPage(root, 'glossary.md', `# Glossary\n\nSee ${BATCH}/02-beta-work, short ${BATCH}/02, and not ${BATCH}/02-beta-work-two nor 2026-10-02_1/02-beta-work.\n`);
    return root;
  }

  test('the folder takes the next free number of its batch; the full ref, the short ref and the folder inside its batch follow', () => {
    const root = withTodos();
    const result = json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`)).renumbered[0];
    expect(result).toMatchObject({ kind: 'todo', from: `${BATCH}/02-beta-work`, to: `${BATCH}/04-beta-work`, unsure: [] });
    expect(exists(root, `.novadev/todos/${BATCH}/02-beta-work`)).toBe(false);
    expect(read(root, `.novadev/todos/${BATCH}/04-beta-work/ai_progress.md`)).toContain(`Continues after ${BATCH}/01-alpha-work; this is ${BATCH}/04, folder 04-beta-work.`);
    expect(readJson(root, `.novadev/todos/${BATCH}/03-gamma/todo.json`).after).toEqual([`${BATCH}/04-beta-work`]);
    // Another todo with a longer slug, and a todo of that name in another batch, are other todos.
    expect(read(root, `${WIKI}/glossary.md`)).toContain(`See ${BATCH}/04-beta-work, short ${BATCH}/04, and not ${BATCH}/02-beta-work-two nor 2026-10-02_1/02-beta-work.`);
    expect(exists(root, '.novadev/todos/2026-10-02_1/02-beta-work/prompt.md')).toBe(true);
    expect(run(root, 'sync').code).toBe(0);
  });

  test('two todos carry the number: the one named moves, and "<batch>/NN" is listed, not guessed', () => {
    const root = withTodos();
    todo(root, `${BATCH}/02-other-work`);
    const result = json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`)).renumbered[0];
    expect(result.to).toBe(`${BATCH}/04-beta-work`);
    expect(read(root, `${WIKI}/glossary.md`)).toContain(`See ${BATCH}/04-beta-work, short ${BATCH}/02, and not`);
    expect(result.unsure.map((line: { path: string }) => line.path)).toEqual([`.novadev/knowledge/wiki/glossary.md`, `.novadev/todos/${BATCH}/04-beta-work/ai_progress.md`]);
    expect(result.next[1]).toBe(`Read the lines under "unsure": each says "${BATCH}/02", which named 2 todos (02-beta-work, 02-other-work). Change the ones that mean 04-beta-work to "${BATCH}/04".`);
    // By its number alone it names two todos: refused, with both.
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/01`)).renumbered[0].from).toBe(`${BATCH}/01-alpha-work`);
    todo(root, `${BATCH}/03-delta`);
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/03`)).error).toBe(`"${BATCH}/03" names 2 todos: 03-delta, 03-gamma. Name the one to renumber by its folder.`);
  });

  test('--to names the number; one that is taken, a todo that is not there and an archived batch are refused', () => {
    const root = withTodos();
    write(root, '.novadev/archive/2026/todos/2026-09-01_1/01-old/ai_completed.md', completed('old'));
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`, '--to', '3')).error).toBe(`${BATCH}/03 is taken here: 03-gamma. Leave --to out, and novadev takes the next free number.`);
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`, '--to', 'four')).error).toBe('--to must be a number, like 04 — not "four".');
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`, '--to', '2')).error).toBe(`${BATCH}/02-beta-work already has the number 02.`);
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/09-nobody`)).error).toBe(`No todo "09-nobody" in todos/${BATCH}/.`);
    expect(json(run(root, 'renumber', 'todo', '2026-09-01_1/01-old')).error).toBe('2026-09-01_1 is archived: an archived todo keeps its number.');
    expect(json(run(root, 'renumber', 'todo', '02-beta-work')).error).toBe('"02-beta-work" is not a todo: name it as <batch>/<folder>, like 2026-10-24_1/02-dark-mode.');
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`, '--to', '12')).renumbered[0].to).toBe(`${BATCH}/12-beta-work`);
  });

  test('the lock this worktree holds on the todo follows it', () => {
    const root = withTodos();
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root);
    expect(run(root, 'work', 'start', `${BATCH}/02-beta-work`, '--agent', AGENT).code).toBe(0);
    expect(json(run(root, 'renumber', 'todo', `${BATCH}/02-beta-work`)).renumbered[0].to).toBe(`${BATCH}/04-beta-work`);
    expect(exists(root, `.novadev/todos/${BATCH}/04-beta-work/working.md`)).toBe(true);
    const locks = Bun.spawnSync({ cmd: ['ls', join(root, '.git', 'novadev', 'locks')] }).stdout.toString().trim().split('\n');
    expect(locks).toEqual([`${BATCH}.04-beta-work.json`]);
    expect(json(run(root, 'work', 'stop', `${BATCH}/04-beta-work`)).state).toBe('released');
  });
});

describe('renumber todo — a todo in work has one lock, on one name', () => {
  /** `main` with a batch of two todos, committed, and two worktrees of it. */
  function inTwoWorktrees(): { main: string; a: string; b: string } {
    const main = project();
    todo(main, `${BATCH}/01-first`);
    todo(main, `${BATCH}/02-second`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const a = join(tempDir(), 'a');
    const b = join(tempDir(), 'b');
    git(main, 'worktree', 'add', '-q', '-b', 'task/a', a);
    git(main, 'worktree', 'add', '-q', '-b', 'task/b', b);
    return { main, a, b };
  }

  test('in work in another worktree: refused with who holds it, also on a dry run, and nothing moves', () => {
    const { main, a, b } = inTwoWorktrees();
    expect(run(b, 'work', 'start', `${BATCH}/01-first`, '--agent', AGENT).code).toBe(0);
    // On the default branch, where a todo other places carry may be renumbered: not while it is in work elsewhere.
    const said = { error: `${BATCH}/01-first is in work in ${b} (${AGENT}): its lock would go on guarding the old number only. Renumber it once that work has stopped (\`novadev work stop\` there).` };
    const refused = run(main, 'renumber', 'todo', `${BATCH}/01-first`);
    expect(refused.code).toBe(1);
    expect(json(refused)).toEqual(said);
    expect(json(run(main, 'renumber', 'todo', `${BATCH}/01-first`, '--dry-run'))).toEqual(said);
    expect(dirty(main)).toBe('');
    // On a task branch it is the default branch's todo: one todo, whoever holds it.
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/01-first`)).error).toStartWith(`${BATCH}/01-first is also on the default branch main under the same name: it is one todo.`);
    expect(dirty(a)).toBe('');
    // The todo beside it, which nobody holds, is the default branch's too: one todo, and not renumbered on a task branch.
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/02-second`, '--dry-run'))).toEqual({
      error: `${BATCH}/02-second is also on the default branch main under the same name: it is one todo. Renumbered here it would have two names until the merge, and work could start on each. A todo both hold clashes with nothing. If another todo of this branch took its number, renumber that one; two todos that are both on the default branch are renumbered there.`,
    });
  });

  test('a lock that is only a file — it came with a merge, no worktree answers for it — is not renumbered away', () => {
    const { main, a, b } = inTwoWorktrees();
    expect(run(main, 'work', 'start', `${BATCH}/01-first`, '--agent', AGENT).code).toBe(0);
    // What a merged and removed worktree leaves behind: working.md in the tree, nothing in the registry.
    Bun.spawnSync({ cmd: ['rm', '-rf', join(main, '.git', 'novadev', 'locks')] });
    const refused = run(main, 'renumber', 'todo', `${BATCH}/01-first`);
    expect(refused.code).toBe(1);
    // Two worktrees show the todo under this name: resumed here it would be refused again, so the end is the one way on.
    const first = [a, b].find((path) => json(refused).error.includes(`in worktree ${path} (`))!;
    expect(json(refused)).toEqual({
      error: `${BATCH}/01-first has a lock in this checkout (working by ${AGENT}) that no worktree of this clone answers for: it came with a merge, or from another clone. Every checkout that has that file reads the todo as in work under its old name. End it (\`novadev work stop ${BATCH}/01-first --take\`), then renumber: resumed here, it would still be refused while in worktree ${first} (branch task/${first === a ? 'a' : 'b'}) and in 1 more place(s) shows the todo under this name.`,
    });
    expect(exists(main, `.novadev/todos/${BATCH}/01-first/working.md`)).toBe(true);
    // With no other worktree, both ways lead on.
    git(main, 'worktree', 'remove', '--force', a);
    git(main, 'worktree', 'remove', '--force', b);
    expect(json(run(main, 'renumber', 'todo', `${BATCH}/01-first`)).error).toEndWith(
      `Resume it here (\`novadev work start ${BATCH}/01-first --take\`) or end it (\`novadev work stop ${BATCH}/01-first --take\`), then renumber.`,
    );
    // Ended, it is a todo nobody holds — and on the default branch that one is renumbered.
    expect(run(main, 'work', 'stop', `${BATCH}/01-first`, '--take').code).toBe(0);
    expect(json(run(main, 'renumber', 'todo', `${BATCH}/01-first`, '--dry-run')).renumbered[0].to).toBe(`${BATCH}/03-first`);
  });

  test('a todo another place has under the same name is one todo: refused on a task branch — in another worktree always, on a branch nobody has checked out unless its number is held twice', () => {
    const { main, a } = inTwoWorktrees();
    todo(a, `${BATCH}/03-mine`);
    todo(a, '2026-10-03_1/01-own-batch');
    commitAll(a, 'mine');
    // A worktree made from this branch and a branch nobody has checked out both carry what this branch made.
    const c = join(tempDir(), 'c');
    git(main, 'worktree', 'add', '-q', '-b', 'task/c', c, 'task/a');
    git(main, 'branch', 'parked', 'task/a');
    const inWorktree = (what: string) =>
      `${what} is also in worktree ${c} (branch task/c) under the same name: renumbered in one worktree, it would have two names until the two are merged, and work could start on each. ` +
      `Renumber it in one worktree only, once no other shows it: bring what that one holds into this branch if it is wanted (\`git merge task/c\`), remove that worktree (\`novadev worktree remove <name>\`, or \`git worktree remove <path>\`), then renumber it here.`;
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/03-mine`))).toEqual({ error: inWorktree(`${BATCH}/03-mine`) });
    expect(json(run(a, 'renumber', 'batch', '2026-10-03_1'))).toEqual({ error: inWorktree('2026-10-03_1') });
    expect(dirty(a)).toBe('');
    // The default branch gives the number 03 to another todo, and makes a batch of that name: now each is held twice.
    todo(main, `${BATCH}/03-other`);
    todo(main, '2026-10-03_1/01-another');
    commitAll(main, 'the same number and the same name on main');
    // Another worktree still shows both: refused all the same (the owner's decision, 2026-12-02) — work could start on both names.
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/03-mine`))).toEqual({ error: inWorktree(`${BATCH}/03-mine`) });
    expect(json(run(a, 'renumber', 'batch', '2026-10-03_1'))).toEqual({ error: inWorktree('2026-10-03_1') });
    // The worktree is removed; its branch and the parked one stay. Nobody can start work there: somebody must begin.
    git(main, 'worktree', 'remove', '--force', c);
    const one = json(run(a, 'renumber', 'todo', `${BATCH}/03-mine`)).renumbered[0];
    expect(one.to).toBe(`${BATCH}/04-mine`);
    expect(one.next).toEqual([
      SYNC_NEXT,
      `${BATCH}/03-mine is also on branch parked and in 1 more place(s) under its old number, until that is merged with this: work that starts there on the old name is not guarded. Bring this renumbering there soon.`,
    ]);
    const batch = json(run(a, 'renumber', 'batch', '2026-10-03_1')).renumbered[0];
    expect(batch.to).toBe('2026-10-03_2');
    expect(batch.next).toEqual([
      SYNC_NEXT,
      `2026-10-03_1 is also on branch parked and in 1 more place(s) under its old name, until that is merged with this: bring this renumbering there soon, and do not rename it there too.`,
    ]);
  });

  test('in work here, and the default branch has it too: refused — it is one todo, and needs no new number', () => {
    const { a } = inTwoWorktrees();
    expect(run(a, 'work', 'start', `${BATCH}/01-first`, '--agent', AGENT).code).toBe(0);
    const refused = run(a, 'renumber', 'todo', `${BATCH}/01-first`);
    expect(refused.code).toBe(1);
    expect(json(refused)).toEqual({
      error: `${BATCH}/01-first is also on the default branch main under the same name: it is one todo. Renumbered here it would have two names until the merge, and work could start on each. A todo both hold clashes with nothing. If another todo of this branch took its number, renumber that one; two todos that are both on the default branch are renumbered there.`,
    });
    expect(exists(a, `.novadev/todos/${BATCH}/01-first/working.md`)).toBe(true);
  });

  test('in work here, a todo only this worktree has: it is renumbered and the lock follows — until another worktree has it too', () => {
    const { main, a } = inTwoWorktrees();
    todo(a, `${BATCH}/03-mine`);
    commitAll(a, 'mine');
    expect(run(a, 'work', 'start', `${BATCH}/03-mine`, '--agent', AGENT).code).toBe(0);
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/03-mine`)).renumbered[0].to).toBe(`${BATCH}/04-mine`);
    expect(exists(a, `.novadev/todos/${BATCH}/04-mine/working.md`)).toBe(true);
    commitAll(a, 'renumbered');
    // A worktree made from this branch shows the todo under the same name: there it would read "open".
    const c = join(tempDir(), 'c');
    git(main, 'worktree', 'add', '-q', '-b', 'task/c', c, 'task/a');
    expect(json(run(a, 'renumber', 'todo', `${BATCH}/04-mine`))).toEqual({
      error:
        `${BATCH}/04-mine is also in worktree ${c} (branch task/c) under the same name: renumbered in one worktree, it would have two names until the two are merged, and work could start on each. ` +
        `Renumber it in one worktree only, once no other shows it: bring what that one holds into this branch if it is wanted (\`git merge task/c\`), remove that worktree (\`novadev worktree remove <name>\`, or \`git worktree remove <path>\`), then renumber it here.`,
    });
    expect(json(run(a, 'work', 'stop', `${BATCH}/04-mine`)).state).toBe('released');
  });
});

describe('renumber batch — a todo of it in work has one lock, on one name', () => {
  /**
   * `main` with a batch of two todos whose NAME its archive also has — the state `novadev doctor` names
   * `novadev renumber batch` for — committed, and two worktrees of it.
   */
  function inTwoWorktrees(): { main: string; a: string; b: string } {
    const main = project();
    write(main, `.novadev/archive/2026/todos/${BATCH}/01-old/prompt.md`, '# prompt — old\n\nDone long ago.\n');
    todo(main, `${BATCH}/01-first`);
    todo(main, `${BATCH}/02-second`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const a = join(tempDir(), 'a');
    const b = join(tempDir(), 'b');
    git(main, 'worktree', 'add', '-q', '-b', 'task/a', a);
    git(main, 'worktree', 'add', '-q', '-b', 'task/b', b);
    return { main, a, b };
  }

  test('a todo of the batch in work in another worktree: refused, also on a dry run, and nothing moves', () => {
    const { main, b } = inTwoWorktrees();
    expect(run(b, 'work', 'start', `${BATCH}/02-second`, '--agent', AGENT).code).toBe(0);
    const said = { error: `${BATCH}/02-second is in work in ${b} (${AGENT}): its lock would go on guarding the old name only. Renumber the batch once that work has stopped (\`novadev work stop\` there).` };
    expect(json(run(main, 'renumber', 'batch', BATCH))).toEqual(said);
    expect(json(run(main, 'renumber', 'batch', BATCH, '--dry-run'))).toEqual(said);
    expect(dirty(main)).toBe('');
    expect(json(run(b, 'work', 'stop', `${BATCH}/02-second`)).state).toBe('released');
    expect(json(run(main, 'renumber', 'batch', BATCH, '--dry-run')).renumbered[0].to).toBe('2026-10-01_2');
  });

  test('a lock that is only a file — on a todo, or on the whole batch — is not renamed away', () => {
    const { main, a, b } = inTwoWorktrees();
    expect(run(main, 'work', 'start', BATCH, '--agent', AGENT).code).toBe(0);
    // What a clone of the project gets: the committed working.md, and no registry.
    Bun.spawnSync({ cmd: ['rm', '-rf', join(main, '.git', 'novadev', 'locks')] });
    const error: string = json(run(main, 'renumber', 'batch', BATCH)).error;
    expect(error).toStartWith(
      `${BATCH}/01-first has a lock in this checkout (working by ${AGENT}) that no worktree of this clone answers for: it came with a merge, or from another clone. Every checkout that has that file reads the todo as in work under its old name. End it (\`novadev work stop ${BATCH} --take\`), then renumber: resumed here, it would still be refused while in worktree `,
    );
    expect(error).toEndWith(' and in 1 more place(s) shows the batch under this name.');
    expect([a, b].some((path) => error.includes(`in worktree ${path} (branch `))).toBe(true);
    expect(exists(main, `.novadev/todos/${BATCH}/working.md`)).toBe(true);
    // Ended, the batch is renamed.
    expect(run(main, 'work', 'stop', BATCH, '--take').code).toBe(0);
    expect(json(run(main, 'renumber', 'batch', BATCH, '--dry-run')).renumbered[0].to).toBe('2026-10-01_2');
  });

  test('in work here while another worktree shows the batch: refused, until the work stops', () => {
    const { main } = inTwoWorktrees();
    expect(run(main, 'work', 'start', `${BATCH}/01-first`, '--agent', AGENT).code).toBe(0);
    expect(json(run(main, 'renumber', 'batch', BATCH)).error).toStartWith(`${BATCH}/01-first is in work here, and the batch is also in worktree `);
    expect(json(run(main, 'work', 'stop', `${BATCH}/01-first`)).state).toBe('released');
    expect(json(run(main, 'renumber', 'batch', BATCH)).renumbered[0].to).toBe('2026-10-01_2');
  });
});

describe('a line that is older than the thing renumbered', () => {
  /** main with a page that already names FEAT-0001, a batch and a short ref — as examples — and a branch that then makes all three. */
  function withOlderLines(): { main: string; wt: string } {
    const main = project();
    todo(main, `${BATCH}/01-shared`);
    wikiPage(main, 'glossary.md', `# Glossary\n\nAn id looks like FEAT-0001 (FEAT-0001, 0002, 0003 …).\nA batch looks like 2026-10-02_1, a short ref like ${BATCH}/02.\n`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const wt = join(tempDir(), 'wt');
    git(main, 'worktree', 'add', '-q', '-b', 'task/beta', wt);
    feature(wt, 'FEAT-0001', 'beta');
    todo(wt, `${BATCH}/02-mine`, { 'ai_completed.md': record('mine', 'FEAT-0001', `This is ${BATCH}/02.\n`) });
    todo(wt, '2026-10-02_1/01-beta-work', { 'ai_completed.md': record('beta-work', 'FEAT-0001', 'Batch 2026-10-02_1 is ours.\n') });
    return { main, wt };
  }

  test('a feature, a batch and a todo this branch made are not meant by a line from before the branch: it is left, and listed', () => {
    const { wt } = withOlderLines();
    const glossary = () => read(wt, `${WIKI}/glossary.md`);
    const before = glossary();

    const feat = json(run(wt, 'renumber', 'feature', 'FEAT-0001-beta', '--to', 'FEAT-0005')).renumbered[0];
    expect(glossary()).toBe(before);
    expect(feat.unsure).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: 'An id looks like FEAT-0001 (FEAT-0001, 0002, 0003 …).' }]);
    expect(feat.next).toContain('Read the lines under "unsure": each names FEAT-0001 in a line that was there before this branch made FEAT-0001-beta. A line that is older than the thing renumbered was left as it is: it cannot mean it. Change one only when you know it should follow.');
    // What the branch itself wrote follows.
    expect(read(wt, `.novadev/todos/${BATCH}/02-mine/ai_completed.md`)).toContain('**Feature:** FEAT-0005\n');

    const batch = json(run(wt, 'renumber', 'batch', '2026-10-02_1')).renumbered[0];
    expect(glossary()).toBe(before);
    expect(batch.unsure).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 11, text: `A batch looks like 2026-10-02_1, a short ref like ${BATCH}/02.` }]);
    expect(read(wt, '.novadev/todos/2026-10-02_2/01-beta-work/ai_completed.md')).toContain('Batch 2026-10-02_2 is ours.');

    const one = json(run(wt, 'renumber', 'todo', `${BATCH}/02-mine`)).renumbered[0];
    expect(glossary()).toBe(before);
    expect(one.to).toBe(`${BATCH}/03-mine`);
    expect(one.unsure).toEqual([{ path: '.novadev/knowledge/wiki/glossary.md', line: 11, text: `A batch looks like 2026-10-02_1, a short ref like ${BATCH}/02.` }]);
    expect(read(wt, `.novadev/todos/${BATCH}/03-mine/ai_completed.md`)).toContain(`This is ${BATCH}/03.`);
  });

  test('a feature that was there before the branch is meant by its old lines: they follow; a todo the default branch has is not renumbered here', () => {
    const main = project();
    feature(main, 'FEAT-0001', 'old');
    todo(main, `${BATCH}/01-shared`);
    wikiPage(main, 'glossary.md', `# Glossary\n\nThe old thing is FEAT-0001.\n`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const wt = join(tempDir(), 'wt');
    git(main, 'worktree', 'add', '-q', '-b', 'task/beta', wt);
    const feat = json(run(wt, 'renumber', 'feature', 'FEAT-0001-old', '--to', 'FEAT-0009')).renumbered[0];
    expect(feat.unsure).toEqual([]);
    expect(read(wt, `${WIKI}/glossary.md`)).toContain('The old thing is FEAT-0009.');
    expect(json(run(wt, 'renumber', 'todo', `${BATCH}/01-shared`, '--to', '9'))).toEqual({
      error: `${BATCH}/01-shared is also on the default branch main under the same name: it is one todo. Renumbered here it would have two names until the merge, and work could start on each. A todo both hold clashes with nothing. If another todo of this branch took its number, renumber that one; two todos that are both on the default branch are renumbered there.`,
    });
  });

  test('with both owners of a number in the checkout, a line from before the branch is still left — also one that holds the whole name', () => {
    const main = project();
    todo(main, `${BATCH}/01-shared`);
    // Old text that happens to name what the branch will make: the feature folder, the bare id, the todo's full ref.
    const oldLine = `Old text spoke of FEAT-0001-beta, of FEAT-0001 and of ${BATCH}/02-mine.`;
    wikiPage(main, 'glossary.md', `# Glossary\n\n${oldLine}\n`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const wt = join(tempDir(), 'wt');
    git(main, 'worktree', 'add', '-q', '-b', 'task/beta', wt);
    feature(wt, 'FEAT-0001', 'beta');
    todo(wt, `${BATCH}/02-mine`, { 'ai_completed.md': record('mine', 'none — a chore') });
    write(wt, `${WIKI}/glossary.md`, `${read(wt, `${WIKI}/glossary.md`)}New text: FEAT-0001-beta is the beta thing, built by ${BATCH}/02-mine (see ${BATCH}/02).\n`);
    run(wt, 'sync');
    commitAll(wt, 'the branch');
    feature(main, 'FEAT-0001', 'alpha');
    todo(main, `${BATCH}/02-theirs`, { 'ai_completed.md': record('theirs', 'none — a chore') });
    run(main, 'sync');
    commitAll(main, 'main');
    git(wt, 'merge', '-q', '--no-edit', '-X', 'ours', 'main');
    const glossary = () => read(wt, `${WIKI}/glossary.md`).split('\n');

    const feat = json(run(wt, 'renumber', 'feature', 'FEAT-0001-beta')).renumbered[0];
    expect(feat.to).toBe('FEAT-0002-beta');
    expect(glossary()[9]).toBe(oldLine);
    expect(glossary()[10]).toBe(`New text: FEAT-0002-beta is the beta thing, built by ${BATCH}/02-mine (see ${BATCH}/02).`);
    // The old line is listed, last, and counted: it cannot mean the feature this branch made.
    expect(feat.unsure[feat.unsure.length - 1]).toEqual({ path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: oldLine });
    expect(feat.unsure.length).toBe(1);
    expect(feat.next).toEqual([
      recordNext('features/FEAT-0002-beta/feature.md'),
      SYNC_NEXT,
      'Read the lines under "unsure": each names FEAT-0001 where novadev could not tell which feature is meant (FEAT-0001-alpha has that id too). Change the ones that mean FEAT-0002-beta. ' +
        'All 1 of them were there before this branch made FEAT-0001-beta: they cannot mean it.',
      readNext('FEAT-0001', 'FEAT-0002'),
    ]);

    const one = json(run(wt, 'renumber', 'todo', `${BATCH}/02-mine`)).renumbered[0];
    expect(one.to).toBe(`${BATCH}/03-mine`);
    expect(glossary()[9]).toBe(oldLine);
    expect(glossary()[10]).toBe(`New text: FEAT-0002-beta is the beta thing, built by ${BATCH}/03-mine (see ${BATCH}/02).`);
    expect(one.unsure).toEqual([
      { path: '.novadev/knowledge/wiki/glossary.md', line: 11, text: `New text: FEAT-0002-beta is the beta thing, built by ${BATCH}/03-mine (see ${BATCH}/02).` },
      { path: '.novadev/knowledge/wiki/glossary.md', line: 10, text: oldLine },
    ]);
    expect(one.next[1]).toBe(
      `Read the lines under "unsure": each says "${BATCH}/02", which named 2 todos (02-mine, 02-theirs). Change the ones that mean 03-mine to "${BATCH}/03". ` +
        `The last 1 name ${BATCH}/02-mine whole, in a line that was there before this branch made it: they were left as they are.`,
    );
  });

  test('on the default branch a todo other places also carry is renumbered — the cure for two that were merged with one number — and the answer says who still has the old one', () => {
    const { main, wt } = withOlderLines();
    const mine = json(run(wt, 'renumber', 'todo', `${BATCH}/02-mine`)).renumbered[0];
    expect(mine.next.filter((line: string) => line.includes('is also'))).toEqual([]);
    const onMain = json(run(main, 'renumber', 'todo', `${BATCH}/01-shared`, '--to', '9', '--dry-run')).renumbered[0];
    expect(onMain.next).toEqual([
      SYNC_NEXT,
      `${BATCH}/01-shared is also in worktree ${wt} (branch task/beta) under its old number, until that is merged with this: work that starts there on the old name is not guarded. Bring this renumbering there soon.`,
    ]);
  });
});

describe('renumber clashes — every number the default branch gave to something else', () => {
  /** main and a task branch that both made FEAT-0001, batch 2026-10-02_1, and todo 02 of a batch they share. */
  function clashing(): { main: string; wt: string } {
    const main = project();
    todo(main, `${BATCH}/01-shared`);
    run(main, 'sync');
    git(main, 'init', '-q', '-b', 'main');
    commitAll(main);
    const wt = join(tempDir(), 'wt');
    git(main, 'worktree', 'add', '-q', '-b', 'task/beta', wt);
    feature(wt, 'FEAT-0001', 'beta');
    todo(wt, `${BATCH}/02-mine`, { 'ai_completed.md': record('mine', 'FEAT-0001') });
    todo(wt, '2026-10-02_1/01-beta-work');
    run(wt, 'sync');
    commitAll(wt, 'the branch');
    feature(main, 'FEAT-0001', 'alpha');
    todo(main, `${BATCH}/02-theirs`, { 'ai_completed.md': record('theirs', 'FEAT-0001') });
    todo(main, '2026-10-02_1/01-alpha-work');
    run(main, 'sync');
    commitAll(main, 'main');
    return { main, wt };
  }

  test('a dry run says the plan; the run cures every problem; the merge then leaves one owner per number', () => {
    const { main, wt } = clashing();
    expect(run(wt, 'sync', '--check').code).toBe(1);

    const plan = json(run(wt, 'renumber', 'clashes', '--dry-run'));
    expect(plan.dryRun).toBe(true);
    expect(plan.renumbered.map((r: { kind: string; from: string; to: string }) => [r.kind, r.from, r.to])).toEqual([
      ['feature', 'FEAT-0001-beta', 'FEAT-0002-beta'],
      ['todo', `${BATCH}/02-mine`, `${BATCH}/03-mine`],
      ['batch', '2026-10-02_1', '2026-10-02_2'],
    ]);
    expect(dirty(wt)).toBe('');
    // The plan names every file where it will be once ALL of it is done: the todo's files are not said under the feature's old folder.
    const planned = plan.renumbered.flatMap((r: { rewritten: { path: string }[] }) => r.rewritten.map((file) => file.path));
    expect(planned.filter((path: string) => path.includes('FEAT-0001-beta'))).toEqual([]);
    expect(planned).toContain('.novadev/knowledge/features/FEAT-0002-beta/work.md');

    const done = json(run(wt, 'renumber', 'clashes', '--by', AGENT));
    expect(done.renumbered.map((r: { to: string }) => r.to)).toEqual(['FEAT-0002-beta', `${BATCH}/03-mine`, '2026-10-02_2']);
    expect(done.renumbered[0].recorded).toEqual(['features/FEAT-0002-beta/feature.md']);
    expect(read(wt, `.novadev/todos/${BATCH}/03-mine/ai_completed.md`)).toContain('**Feature:** FEAT-0002\n');
    const after = run(wt, 'sync');
    expect(after.stdout).not.toContain('since the last commit');
    commitAll(wt, 'renumbered');
    expect(run(wt, 'sync', '--check').code).toBe(0);
    expect(json(run(wt, 'renumber', 'clashes'))).toEqual({ renumbered: [], nothing: 'No number of this branch is taken by something else on the default branch.' });

    // The merge: two features with two ids, two batches, three todos with three numbers.
    // (The fixture has no merge rules for derived files, so the branch's side of an index is taken; sync rewrites it.)
    git(main, 'merge', '-q', '--no-edit', '-X', 'theirs', 'task/beta');
    run(main, 'sync');
    const merged = run(main, 'sync', '--check');
    expect(merged.stdout).not.toContain('duplicate id');
    expect(merged.stdout).not.toContain('share the number');
    expect(merged.code).toBe(0);
    expect(read(main, `.novadev/todos/${BATCH}/02-theirs/ai_completed.md`)).toContain('**Feature:** FEAT-0001\n');
    expect(json(run(main, 'todo', 'show', `${BATCH}/02`)).ref).toBe(`${BATCH}/02-theirs`);
  });

  test('with the default branch merged in first, the dry run still says every path and quotes every line as the real run does', () => {
    const { wt } = clashing();
    // beta's own page names its todo by the short ref: the feature's renumbering changes that line, and the todo's lists it.
    const page = '.novadev/knowledge/features/FEAT-0001-beta/feature.md';
    write(wt, page, `${read(wt, page)}\nThe beta thing (FEAT-0001) is built by ${BATCH}/02.\n`);
    commitAll(wt, 'a line');
    git(wt, 'merge', '-q', '--no-edit', '-X', 'ours', 'main');
    run(wt, 'sync');
    commitAll(wt, 'the default branch merged in');

    const plan = json(run(wt, 'renumber', 'clashes', '--dry-run'));
    expect(dirty(wt)).toBe('');
    const done = json(run(wt, 'renumber', 'clashes'));
    expect(plan.renumbered).toEqual(done.renumbered);
    expect(done.renumbered.map((r: { to: string }) => r.to)).toEqual(['FEAT-0002-beta', `${BATCH}/03-mine`, '2026-10-02_1/02-beta-work']);
    // The line the todo's renumbering could not attribute is quoted as the feature's renumbering left it.
    expect(plan.renumbered[1].unsure).toContainEqual({ path: '.novadev/knowledge/features/FEAT-0002-beta/feature.md', line: expect.any(Number), text: `The beta thing (FEAT-0002) is built by ${BATCH}/02.` });
  });

  test('a clash that is not this checkout\'s to cure now is said under "left", and the others are renumbered', () => {
    const { main, wt } = clashing();
    // A second worktree of the same branch holds the todo in work, and shares the batch whose name the default branch also gave out.
    const other = join(tempDir(), 'other');
    git(main, 'worktree', 'add', '-q', '-b', 'task/beta-two', other, 'task/beta');
    expect(run(other, 'work', 'start', `${BATCH}/02-mine`, '--agent', AGENT).code).toBe(0);
    const answer = json(run(wt, 'renumber', 'clashes'));
    // The other worktree shows the todo (in work there) and the batch under the same names: neither is renumbered
    // in one of the two (the owner's decision, 2026-12-02). The feature is.
    expect(answer.renumbered.map((r: { to: string }) => r.to)).toEqual(['FEAT-0002-beta']);
    const inOther = (what: string, holder: string) =>
      `${what} is also in worktree ${other} (branch task/beta-two) under the same name${holder}: renumbered in one worktree, it would have two names until the two are merged, and work could start on each. ` +
      `Renumber it in one worktree only, once no other shows it: bring what that one holds into this branch if it is wanted (\`git merge task/beta-two\`), remove that worktree (\`novadev worktree remove <name>\`, or \`git worktree remove <path>\`), then renumber it here.`;
    // The todo's holder is named; the batch has no todo in work.
    expect(answer.left).toEqual([`todo ${BATCH}/02-mine: not renumbered — ${inOther(`${BATCH}/02-mine`, `, in work there (${AGENT})`)}`, `batch 2026-10-02_1: not renumbered — ${inOther('2026-10-02_1', '')}`]);
    expect(answer.nothing).toBeUndefined();
    expect(exists(wt, `.novadev/todos/${BATCH}/02-mine`)).toBe(true);
    expect(exists(wt, '.novadev/todos/2026-10-02_1/01-beta-work')).toBe(true);
  });

  test('a number a sibling worktree also took is left for the two to settle, and named', () => {
    const { main, wt } = clashing();
    const sibling = join(tempDir(), 'sibling');
    git(main, 'worktree', 'add', '-q', '-b', 'task/gamma', sibling, 'HEAD~1');
    feature(sibling, 'FEAT-0002', 'gamma');
    feature(wt, 'FEAT-0002', 'beta-two');
    const answer = json(run(wt, 'renumber', 'clashes', '--dry-run'));
    expect(answer.left).toEqual([`feature FEAT-0002-beta-two: also FEAT-0002-gamma in worktree ${sibling} (branch task/gamma) — one of the two renumbers: \`novadev renumber feature FEAT-0002-beta-two\` here, or the same there`]);
    // The free id is past the sibling's.
    expect(answer.renumbered[0]).toMatchObject({ from: 'FEAT-0001-beta', to: 'FEAT-0003-beta' });
  });
});

describe('the command line', () => {
  test('an unknown subcommand prints the usage; an unknown option, a missing name and a name too many are refused as JSON', () => {
    const root = project();
    const usage = run(root, 'renumber', 'everything');
    expect(usage.code).toBe(2);
    expect(usage.stderr).toBe(`${USAGE}\n`);
    expect(json(run(root, 'renumber', 'feature', 'FEAT-0001-x', '--force'))).toEqual({ error: `Unknown option "--force".\n${USAGE}` });
    expect(json(run(root, 'renumber', 'feature'))).toEqual({ error: USAGE });
    expect(json(run(root, 'renumber', 'feature', 'a', 'b'))).toEqual({ error: USAGE });
    expect(json(run(root, 'renumber', 'batch', BATCH, '--to'))).toEqual({ error: `--to needs a value.\n${USAGE}` });
    expect(json(run(root, 'renumber', 'clashes', '--to', 'FEAT-0002')).error).toStartWith('"clashes" takes no name and no --to');
    expect(run(root, 'renumber', 'clashes').code).toBe(0);
  });
});
