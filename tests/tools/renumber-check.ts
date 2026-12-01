// Is a renumbering complete, and did it change nothing else? A tester's checker for `novadev renumber`.
//
//   bun tests/tools/renumber-check.ts baseline <project> <folder>           BEFORE: what sync, doctor, links, status, the lists say
//   bun tests/tools/renumber-check.ts check <project> <answer.json> [<folder>]   AFTER the real run (and `novadev sync`), BEFORE the commit
//
// <project> is a throw-away copy (tests/tools/copy-project.sh) whose tree was clean and committed before the
// renumbering: HEAD is "before", the files on disk are "after". <answer.json> is the JSON the real run answered.
// It checks, with its own token rules (not the ones of src/renumber.ts):
//   1. every moved folder is gone from its old place and is at its new one;
//   2. no mention of the old number is left in any file under .novadev/, outside the lines `unsure` listed;
//   3. every changed file changed ONLY by old → new (each line is as in HEAD, or as in HEAD with the new
//      number); what differs otherwise is printed, to be read: stamps, new log entries, derived files;
//      WITH TWO OWNERS of the number in the checkout (the answer has `unsure` lines, or another feature folder
//      carries the old id) a line may also keep the bare number and change only the folder's whole name, and
//      what is the other owner's own (its folders, its line in a derived index) may keep the old number;
//   4. nothing changed outside .novadev/;
//   5. the knowledge log gained exactly one "Update" entry per concept under `recorded`, and no concept lost a
//      `verified` stamp;
//   6. each feature's derived work.md lists the same todos and commits as before, under the new number;
//   7. `novadev sync` has no PROBLEMS and no "since the last commit"; `sync --check`, `doctor`, `links`, `status`,
//      `todo list` and `features` say what the baseline said, the number aside (when <folder> is given).
// It writes nothing in the project but what `novadev sync` writes. Exit 1 when a check fails.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CLI = resolve(import.meta.dir, '../../bin/novadev.ts');
const SAID: [string, string[]][] = [
  ['sync-check', ['sync', '--check']],
  ['doctor', ['doctor']],
  ['links', ['links']],
  ['status', ['status']],
  ['todo-list', ['todo', 'list', '--json']],
  ['features', ['features']],
];
type Item = { kind: 'feature' | 'batch' | 'todo'; from: string; to: string; moved: { from: string; to: string }[]; rewritten: { path: string }[]; unsure: { path: string; line: number }[]; recorded?: string[] };

const [mode, projectArg, second, third] = process.argv.slice(2);
if ((mode !== 'baseline' && mode !== 'check') || projectArg === undefined || second === undefined) {
  console.error('usage: renumber-check.ts baseline <project> <folder> | check <project> <answer.json> [<baseline folder>]');
  process.exit(2);
}
const root = resolve(projectArg);
const sh = (cmd: string, args: string[]) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
const novadev = (args: string[]) => {
  const run = sh('bun', [CLI, ...args]);
  return `exit ${run.status}\n${run.stdout}${run.stderr}`;
};
const esc = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let failed = 0;
const say = (ok: boolean, line: string, more: string[] = []) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
  for (const text of more.slice(0, 40)) console.log(`       ${text.slice(0, 260)}`);
  if (more.length > 40) console.log(`       … and ${more.length - 40} more`);
};

if (mode === 'baseline') {
  if (sh('git', ['status', '--porcelain']).stdout !== '') console.log('note: the tree is not clean — commit first, or HEAD is not "before"');
  mkdirSync(second, { recursive: true });
  for (const [name, args] of SAID) writeFileSync(join(second, `${name}.txt`), novadev(args));
  console.log(`baseline of ${root} written to ${second}`);
  process.exit(0);
}

const items: Item[] = JSON.parse(readFileSync(second, 'utf8')).renumbered ?? [];
if (items.length === 0) say(false, 'the answer holds no "renumbered" entry');

/** The old → new tokens of one item: [pattern, replacement, only under this folder]. */
type Rule = [RegExp, string, string?];
function rules(item: Item): { old: RegExp[]; forth: Rule[]; partial: Rule[] } {
  if (item.kind === 'feature') {
    const [a, b] = [/^FEAT-\d+/.exec(item.from)![0], /^FEAT-\d+/.exec(item.to)![0]];
    const token = (id: string) => new RegExp(`(?<![A-Za-z0-9])${esc(id)}(?![0-9])`, 'g');
    return { old: [token(a)], forth: [[token(a), b]], partial: [[new RegExp(`(?<![A-Za-z0-9])${esc(item.from)}(?![a-z0-9-])`, 'g'), item.to]] };
  }
  if (item.kind === 'batch') {
    const token = (name: string) => new RegExp(`(?<![0-9A-Za-z_-])${esc(name)}(?![0-9])`, 'g');
    return { old: [token(item.from)], forth: [[token(item.from), item.to]], partial: [[token(item.from), item.to]] };
  }
  const [batch, a] = item.from.split('/') as [string, string];
  const b = item.to.split('/')[1]!;
  const [na, nb] = [/^\d+/.exec(a)![0], /^\d+/.exec(b)![0]];
  const full = (folder: string) => new RegExp(`(?<![0-9A-Za-z_-])${esc(`${batch}/${folder}`)}(?![a-z0-9-])`, 'g');
  const short = (n: string) => new RegExp(`(?<![0-9A-Za-z_-])${esc(`${batch}/${n}`)}(?![0-9A-Za-z-])`, 'g');
  const bare = (folder: string) => new RegExp(`(?<![A-Za-z0-9_/-])${esc(folder)}(?![a-z0-9-])`, 'g');
  const inBatch = `.novadev/todos/${batch}/`;
  return {
    old: [full(a), short(na)],
    forth: [[full(a), `${batch}/${b}`], [short(na), `${batch}/${nb}`], [bare(a), b, inBatch]],
    partial: [[full(a), `${batch}/${b}`], [bare(a), b, inBatch]],
  };
}
/** `path` '*' is "anywhere": what a command printed, not a file. */
const apply = (text: string, path: string, list: Rule[]) => list.reduce((out, [re, to, only]) => (only === undefined || path === '*' || path.startsWith(only) ? out.replace(re, to) : out), text);

// Where a path of "after" was "before": the moves undone, last item first.
const before = (path: string) => {
  let out = path;
  for (const item of [...items].reverse()) for (const move of item.moved) if (out === move.to || out.startsWith(`${move.to}/`)) out = move.from + out.slice(move.to.length);
  return out;
};
const atHead = (path: string): string | null => {
  const run = sh('git', ['show', `HEAD:${path}`]);
  return run.status === 0 ? run.stdout : null;
};
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(join(root, dir)).sort()) {
    const path = `${dir}/${name}`;
    const stat = lstatSync(join(root, path));
    if (stat.isDirectory()) walk(path);
    else if (stat.isFile() && !/\.(png|jpe?g|gif|webp|pdf|zip|gz|mp4|mov|ico|woff2?)$/i.test(name)) files.push(path);
  }
};
walk('.novadev');
const text = new Map(files.map((path) => [path, readFileSync(join(root, path), 'utf8')]));

// 1 — the folders
for (const item of items) {
  for (const move of item.moved) say(!existsSync(join(root, move.from)) && existsSync(join(root, move.to)), `moved: ${move.from} → ${move.to}`);
}

// 2 — no mention of the old number is left (the log entries the run wrote say "X was renumbered to Y": those name it on purpose)
const forth = (content: string, path: string) => items.reduce((out, item) => apply(out, before(path), rules(item).forth), content);
/** The same, where only the whole folder name changed and a bare number was left (two owners). */
const partly = (content: string, path: string) => items.reduce((out, item) => apply(out, before(path), rules(item).partial), content);
const LOG = '.novadev/knowledge/log.md';
const logWas = new Set([...forth(atHead(LOG) ?? '', LOG).split('\n'), ...partly(atHead(LOG) ?? '', LOG).split('\n')]);
const logAdded = (text.get(LOG) ?? '').split('\n').filter((line) => line.trim() !== '' && !logWas.has(line));
for (const item of items) {
  const unsure = new Set(item.unsure.map((u) => `${u.path}:${u.line}`));
  const left: string[] = [];
  // Another feature folder with the old id: what is under it (and under its test task) is its own, and so is a line that names its folder.
  const oldId = /^FEAT-\d+/.exec(item.from)?.[0];
  const twins = item.kind === 'feature' ? readdirSync(join(root, '.novadev/knowledge/features')).filter((name) => name.startsWith(`${oldId}-`)) : [];
  const theirs = (path: string, line: string) => twins.some((twin) => path.startsWith(`.novadev/knowledge/features/${twin}/`) || path.includes(`/totest/${twin}/`) || line.includes(twin));
  for (const [path, content] of text) {
    content.split('\n').forEach((line, index) => {
      if (path === LOG && logAdded.includes(line)) return;
      if (theirs(path, line)) return;
      if (rules(item).old.some((re) => new RegExp(re.source).test(line)) && !unsure.has(`${path}:${index + 1}`)) left.push(`${path}:${index + 1}: ${line.trim()}`);
    });
  }
  if (twins.length > 0) console.log(`info ${oldId} has another owner here (${twins.join(', ')}): its own folders and the lines that name its folder are left out of the next check`);
  say(left.length === 0, `${item.kind} ${item.from}: ${left.length} line(s) still name the old number outside "unsure" (${item.unsure.length} line(s) under "unsure")`, left);
}

// 3 — every change is old → new, and nothing else (a line is as in HEAD, or as in HEAD with the new number); 5 — the stamps
const other: string[] = [];
const changed = new Set<string>();
const verified = (content: string) => (/^verified:\n((?: {2}- .*\n)*)/m.exec(content.split('\n---')[0] ?? '')?.[1] ?? '').trim().split('\n').filter((line) => line !== '');
const lostStamps: string[] = [];
for (const [path, content] of text) {
  const was = atHead(before(path));
  if (was === null) {
    other.push(`${path}: a new file (not in HEAD at ${before(path)})`);
    continue;
  }
  if (content !== was) changed.add(path);
  for (const stamp of verified(was)) if (!verified(content).includes(stamp)) lostStamps.push(`${path}: lost ${stamp.trim()}`);
  const [now, then] = [content.split('\n'), was.split('\n')];
  const allowed = new Set([...then, ...then.map((line) => forth(line, path)), ...then.map((line) => partly(line, path))]);
  const added = now.filter((line) => !allowed.has(line));
  const kept = new Set(now);
  const removed = then.filter((line) => !kept.has(line) && !kept.has(forth(line, path)) && !kept.has(partly(line, path)));
  if (added.length === 0 && removed.length === 0 && now.length === then.length) continue;
  other.push(`${path}: ${added.length} line(s) are new or differ beyond the number, ${removed.length} line(s) of HEAD are gone (${then.length} → ${now.length} lines)`, ...removed.slice(0, 6).map((l) => `  - ${l}`), ...added.slice(0, 6).map((l) => `  + ${l}`));
}
const gone = sh('git', ['ls-files', '.novadev']).stdout.split('\n').filter((path) => path !== '' && !existsSync(join(root, path)) && !items.some((item) => item.moved.some((move) => path.startsWith(`${move.from}/`))));
say(gone.length === 0, `${gone.length} tracked file(s) of .novadev/ are gone without a move`, gone);
console.log(`info the text of ${changed.size} file(s) differs from HEAD; the lines below are every difference that is NOT old → new — read them:`);
for (const line of other) console.log(`       ${line.slice(0, 300)}`);
// A path an item names is where the file was after ITS move: a later item of the same run may have moved it on.
const later = (path: string, from: number) => items.slice(from + 1).reduce((out, item) => item.moved.reduce((p, move) => (p === move.from || p.startsWith(`${move.from}/`) ? move.to + p.slice(move.from.length) : p), out), path);
const named = new Set(items.flatMap((item, index) => item.rewritten.map((file) => later(file.path, index))));
const unnamed = [...changed].filter((path) => !named.has(path) && !/\/(index|work|tests|completed)\.md$/.test(path) && path !== '.novadev/knowledge/log.md');
say(unnamed.length === 0, `${unnamed.length} changed file(s) the answer's "rewritten" does not name (derived files and the log aside)`, unnamed);
const untouched = [...named].filter((path) => !changed.has(path));
say(untouched.length === 0, `${untouched.length} file(s) under "rewritten" that are the same as in HEAD`, untouched);
say(lostStamps.length === 0, `${lostStamps.length} "verified" stamp(s) lost`, lostStamps);
const recorded = items.flatMap((item) => item.recorded ?? []);
const updates = logAdded.filter((line) => line.startsWith('* **Update**'));
const perConcept = recorded.map((concept) => `${concept}: ${updates.filter((line) => line.includes(`](${concept})`)).length}`);
say(perConcept.every((line) => line.endsWith(': 1')) && logAdded.filter((line) => !line.startsWith('## ')).length === recorded.length, `the log gained ${updates.length} "Update" entr(ies) for ${recorded.length} recorded concept(s)`, perConcept.filter((line) => !line.endsWith(': 1')));

// 4 — nothing outside .novadev/
const outside = sh('git', ['status', '--porcelain']).stdout.split('\n').filter((line) => line !== '' && !line.slice(3).replace(/^"/, '').startsWith('.novadev/'));
say(outside.length === 0, `${outside.length} change(s) outside .novadev/`, outside);

// 6 — work.md: the same todos and commits
for (const path of files.filter((file) => /\/features\/[^/]+\/work\.md$/.test(file))) {
  const was = atHead(before(path));
  const rows = (content: string) => content.split('\n').filter((line) => line.startsWith('- `')).sort();
  if (was === null) continue;
  const [now, then] = [rows(text.get(path)!), rows(forth(was, path))];
  if (JSON.stringify(now) !== JSON.stringify(then)) say(false, `${path}: its todos and commits changed`, [`before: ${then.join(' | ')}`, `after:  ${now.join(' | ')}`]);
}
console.log(`info work.md of ${files.filter((file) => /\/features\/[^/]+\/work\.md$/.test(file)).length} feature(s) compared with HEAD (todos and commits)`);

// 7 — what novadev says now
const sync = novadev(['sync']);
say(!/PROBLEMS/.test(sync), '`novadev sync` lists no PROBLEMS', sync.split('\n').filter((line) => /✗/.test(line)));
say(!/since the last commit/.test(sync), '`novadev sync` has no "since the last commit" action', sync.split('\n').filter((line) => /since the last commit/.test(line)));
if (third !== undefined) {
  for (const [name, args] of SAID) {
    const now = novadev(args);
    const was = items.reduce((out, item) => apply(out, '*', rules(item).forth), readFileSync(join(third, `${name}.txt`), 'utf8'));
    const [a, b] = [now.split('\n'), was.split('\n')];
    const diff = [...b.filter((line) => !a.includes(line)).map((l) => `- ${l}`), ...a.filter((line) => !b.includes(line)).map((l) => `+ ${l}`)];
    say(diff.length === 0, `\`novadev ${args.join(' ')}\` says what it said before, the number aside (${now.split('\n')[0]})`, diff);
  }
}
console.log(failed === 0 ? '\nrenumber-check: every check passed' : `\nrenumber-check: ${failed} check(s) FAILED`);
process.exit(failed === 0 ? 0 : 1);
