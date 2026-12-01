// What do the numbers cost? Times novadev's read-only commands with this checkout's CLI and with another one.
//
//   bun tests/tools/time-commands.ts <folder to run in> <the other CLI's bin/novadev.ts> [runs]
//
// It runs `sync --check`, `doctor` and `file-todo plan` in <folder> — `runs` times each (3 when left out), one
// CLI after the other, in turns — and prints every run in milliseconds, the median per CLI, and the difference.
// All three commands write nothing. The first run of each pair warms the file cache and is not counted.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const [folder, other, runsArg] = process.argv.slice(2);
if (folder === undefined || other === undefined) {
  console.error('usage: time-commands.ts <folder to run in> <the other CLI\'s bin/novadev.ts> [runs]');
  process.exit(2);
}
const runs = Number(runsArg ?? 3);
const CLIS: [string, string][] = [
  ['under test', resolve(import.meta.dir, '../../bin/novadev.ts')],
  ['other', resolve(other)],
];
const COMMANDS = [['sync', '--check'], ['doctor'], ['file-todo', 'plan']];
const once = (cli: string, args: string[]): { ms: number; code: number | null } => {
  const started = performance.now();
  const run = spawnSync('bun', [cli, ...args], { cwd: resolve(folder), stdio: 'ignore' });
  return { ms: performance.now() - started, code: run.status };
};
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;

console.log(`in ${resolve(folder)} — ${runs} run(s) each, milliseconds`);
for (const args of COMMANDS) {
  for (const [, cli] of CLIS) once(cli, args); // warm-up
  const times = new Map<string, number[]>(CLIS.map(([name]) => [name, []]));
  const codes = new Map<string, number | null>();
  for (let i = 0; i < runs; i++) {
    for (const [name, cli] of CLIS) {
      const run = once(cli, args);
      times.get(name)!.push(run.ms);
      codes.set(name, run.code);
    }
  }
  console.log(`\nnovadev ${args.join(' ')}`);
  for (const [name] of CLIS) console.log(`  ${name.padEnd(10)} ${times.get(name)!.map((ms) => ms.toFixed(0).padStart(5)).join(' ')}   median ${median(times.get(name)!).toFixed(0)}   (exit ${codes.get(name)})`);
  console.log(`  the CLI under test adds ${(median(times.get('under test')!) - median(times.get('other')!)).toFixed(0)} ms (median)`);
}
