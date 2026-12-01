// What does the numbers audit say in every worktree of a clone? Read-only: it reads files and asks git.
//
//   bun tests/tools/audit-numbers.ts <any checkout of the clone> [<project folder below the checkout's top>]
//
// For each worktree of the clone that holds the project it calls `auditNumbers` of src/numbers.ts — what
// `novadev sync` and `novadev doctor` would say about numbers there — and prints every problem and every
// action in full, with the time each worktree took. Nothing is written, in the clone or anywhere else.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { worktreeList } from '../../src/git.ts';
import { auditNumbers } from '../../src/numbers.ts';

const [checkout, below = ''] = process.argv.slice(2);
if (checkout === undefined) {
  console.error('usage: audit-numbers.ts <any checkout of the clone> [<project folder below the top>]');
  process.exit(2);
}
let [problems, actions, seen] = [0, 0, 0];
const started = performance.now();
for (const worktree of worktreeList(checkout) ?? []) {
  const root = join(worktree.path, below);
  if (!existsSync(join(root, '.novadev'))) continue;
  const before = performance.now();
  const audit = auditNumbers(root);
  seen++;
  problems += audit.problems.length;
  actions += audit.actions.length;
  console.log(`[${worktree.branch ?? 'detached'}] ${worktree.path} — ${audit.problems.length} problem(s), ${audit.actions.length} action(s), ${(performance.now() - before).toFixed(0)} ms`);
  for (const line of audit.problems) console.log(`  PROBLEM ${line}`);
  for (const line of audit.actions) console.log(`  action  ${line}`);
}
console.log(`\n${problems} problem(s) and ${actions} action(s) in ${seen} worktree(s); ${((performance.now() - started) / 1000).toFixed(1)} s in all`);
