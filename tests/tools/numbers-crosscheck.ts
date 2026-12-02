// A second opinion on the numbers audit: which numbers are held twice in a clone, found WITHOUT src/numbers.ts.
//
//   bun tests/tools/numbers-crosscheck.ts <any checkout of the clone> [<project folder below the checkout's top>]
//
// Read-only: it lists folders and asks git (`worktree list`, `symbolic-ref`, `ls-tree`). For every worktree of the
// clone that holds the project it prints, by its own plain rules:
//   - two feature folders of the checkout with one id;
//   - two todo folders with one number in a batch of todos/ (a finished batch — completed.md — is marked);
//   - (round rev 3) a batch name that is in todos/ AND in the archive of the same checkout: two batches of one
//     name — the state `novadev sync` on the default branch stops on when the one in todos/ is due for the archive;
//   - against the tip of the default branch (when the worktree is on another branch): a feature folder the
//     default branch does not have, whose id it has under another folder; a todo folder it does not have, whose
//     number it has in that batch under another folder — the batch is marked "shared" when both sides hold a
//     same todo folder, "same name only" when none, and "archived" when the default branch has it in its archive;
//   - (round rev 3) against that tip: a batch of todos/ here that the default branch has under the same name with
//     NONE of its todo folders, whether or not a todo number collides (the audit speaks only when one does).
// It knows none of the audit's exceptions (a folder renamed since the branch point, what is already on the
// default branch, a sibling that only carries the default branch's folder): compare its lines with
// `bun tests/tools/audit-numbers.ts <checkout>` and explain every difference. A line here that the audit does
// not say, and that no exception explains, is a duplicate the audit misses.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [checkout, below = ''] = process.argv.slice(2);
if (checkout === undefined) {
  console.error('usage: numbers-crosscheck.ts <any checkout of the clone> [<project folder below the top>]');
  process.exit(2);
}
const git = (cwd: string, args: string[]): string | null => {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });
  return run.status === 0 ? run.stdout : null;
};
const dirs = (path: string): string[] => (existsSync(path) ? readdirSync(path).filter((name) => statSync(join(path, name)).isDirectory()).sort() : []);
const FEATURE = /^(FEAT-\d+)-/;
const BATCH = /^\d{4}-\d{2}-\d{2}_\d+$/;
const number = (folder: string): string | null => /^(\d+)-/.exec(folder)?.[1] ?? null;

// The worktrees, and the default branch as git names it (origin/HEAD first, then main or master).
const worktrees: { path: string; branch: string | null }[] = [];
for (const block of (git(checkout, ['worktree', 'list', '--porcelain']) ?? '').split('\n\n')) {
  const path = /^worktree (.+)$/m.exec(block)?.[1];
  if (path === undefined || /^bare$/m.test(block)) continue;
  worktrees.push({ path, branch: /^branch refs\/heads\/(.+)$/m.exec(block)?.[1] ?? null });
}
const head = git(checkout, ['symbolic-ref', '-q', '--short', 'refs/remotes/origin/HEAD'])?.trim().replace(/^origin\//, '');
const branches = (git(checkout, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']) ?? '').split('\n');
const base = head !== undefined && head !== '' && branches.includes(head) ? head : branches.includes('main') ? 'main' : branches.includes('master') ? 'master' : null;
const prefix = below === '' ? '' : `${below.replace(/\/+$/, '')}/`;

/** The folders directly under `path` in the tree of `ref`. */
const atRef = (ref: string, path: string): string[] =>
  (git(checkout, ['ls-tree', '-d', '--name-only', `${ref}:${prefix}${path}`]) ?? '').split('\n').filter((name) => name !== '');
const baseFeatures = base === null ? [] : atRef(base, '.novadev/knowledge/features');
const baseBatch = new Map<string, string[]>();
const baseYears = base === null ? [] : atRef(base, '.novadev/archive');
/** The todo folders of `batch` on the default branch — in todos/, or in its archive (an archived batch still owns its numbers). */
const onBase = (batch: string): string[] => {
  if (base === null) return [];
  if (!baseBatch.has(batch)) baseBatch.set(batch, [...atRef(base, `.novadev/todos/${batch}`), ...baseYears.flatMap((year) => atRef(base, `.novadev/archive/${year}/todos/${batch}`))]);
  return baseBatch.get(batch)!;
};
const archivedOnBase = (batch: string): boolean => base !== null && atRef(base, `.novadev/todos/${batch}`).length === 0 && onBase(batch).length > 0;

let lines = 0;
const say = (line: string) => {
  lines++;
  console.log(`  ${line}`);
};
let seen = 0;
for (const worktree of worktrees) {
  const nd = join(worktree.path, below, '.novadev');
  if (!existsSync(nd)) continue;
  seen++;
  console.log(`[${worktree.branch ?? 'detached'}] ${worktree.path}`);
  const features = dirs(join(nd, 'knowledge', 'features')).filter((name) => FEATURE.test(name));
  const byId = new Map<string, string[]>();
  for (const folder of features) byId.set(FEATURE.exec(folder)![1]!, [...(byId.get(FEATURE.exec(folder)![1]!) ?? []), folder]);
  for (const [id, folders] of byId) if (folders.length > 1) say(`here: ${id} is ${folders.length} features — ${folders.join(', ')}`);
  const batches = dirs(join(nd, 'todos')).filter((name) => BATCH.test(name));
  for (const batch of batches) {
    const todos = dirs(join(nd, 'todos', batch));
    const byNumber = new Map<string, string[]>();
    for (const folder of todos) if (number(folder) !== null) byNumber.set(number(folder)!, [...(byNumber.get(number(folder)!) ?? []), folder]);
    const finished = existsSync(join(nd, 'todos', batch, 'completed.md')) ? ' (a finished batch)' : '';
    for (const [n, folders] of byNumber) if (folders.length > 1) say(`here: ${batch}/${n} is ${folders.length} todos${finished} — ${folders.join(', ')}`);
    // The same name in this checkout's own archive: two batches of one name in one tree.
    for (const year of dirs(join(nd, 'archive'))) {
      const archived = join(nd, 'archive', year, 'todos', batch);
      if (existsSync(archived)) say(`here: ${batch} is in todos/ (${todos.join(', ') || 'no todo'}) AND in archive/${year}/todos/ (${dirs(archived).join(', ') || 'no todo'}) — two batches of one name`);
    }
  }
  if (base === null || worktree.branch === base) continue;
  for (const folder of features) {
    if (baseFeatures.includes(folder)) continue;
    const theirs = baseFeatures.find((other) => FEATURE.exec(other)?.[1] === FEATURE.exec(folder)![1]);
    if (theirs !== undefined) say(`against ${base}: ${folder} — ${base} has ${theirs}`);
  }
  for (const batch of batches) {
    const [mine, theirs] = [dirs(join(nd, 'todos', batch)), onBase(batch)];
    if (theirs.length === 0) continue;
    const shared = `${mine.some((folder) => theirs.includes(folder)) ? 'shared' : 'same name only'}${archivedOnBase(batch) ? `, archived on ${base}` : ''}`;
    // Two batches that share only the name, and no todo number: nothing below would say it.
    if (!mine.some((folder) => theirs.includes(folder)) && !mine.some((folder) => number(folder) !== null && theirs.some((t) => number(t) === number(folder)))) {
      say(`against ${base}: batch ${batch} (${mine.join(', ') || 'no todo'}) — ${base} has a batch of this name with none of its todos (${theirs.join(', ')})${archivedOnBase(batch) ? `, archived on ${base}` : ''}; no todo number collides`);
    }
    for (const folder of mine) {
      if (theirs.includes(folder) || number(folder) === null) continue;
      const other = theirs.find((t) => number(t) === number(folder));
      if (other !== undefined) say(`against ${base}: ${batch}/${folder} — ${base} has ${other} (the batch: ${shared})`);
    }
  }
}
console.log(`\n${lines} line(s) in ${seen} worktree(s); the default branch: ${base ?? '(none found)'}`);
