// `novadev new [slug…]` — scaffold today's next batch folder (+ optional todo folders).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { novadevDir, requireProjectRoot, todayStamp } from './lib.ts';
import { freeBatchName } from './numbers.ts';

export function newBatch(slugs: string[]): void {
  const root = requireProjectRoot();
  const todos = join(novadevDir(root), 'todos');
  const today = todayStamp();

  // One past the highest batch of today — in todos/ and in the archive (an archived batch still claims its
  // N: recreating the name would make the new batch un-archivable), here and in every other worktree and
  // local branch of the clone (numbers.ts): two worktrees must not both open `<today>_1`.
  const batch = freeBatchName(root, today);
  const batchDir = join(todos, batch);
  mkdirSync(batchDir, { recursive: true });

  const cleanSlugs = slugs.map((s, i) =>
    /^\d/.test(s) ? s : `${String(i + 1).padStart(2, '0')}-${s}`,
  );
  for (const slug of cleanSlugs) {
    const dir = join(batchDir, slug);
    mkdirSync(dir, { recursive: true });
    const brief = join(dir, 'prompt.txt');
    if (!existsSync(brief)) writeFileSync(brief, '');
  }

  console.log(`created ${batchDir.replace(root + '/', '')}/`);
  for (const slug of cleanSlugs) console.log(`  ${slug}/prompt.txt  (empty — write the brief)`);
  if (cleanSlugs.length === 0) {
    console.log('  (no todo folders yet — add <slug>/ folders with a brief inside)');
  }
}
