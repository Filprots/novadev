// Is a renumbering complete, and did it change nothing else? A tester's checker for `novadev renumber`.
//
//   bun tests/tools/renumber-check.ts baseline <project> <folder>           BEFORE: what sync, doctor, links, status, the lists say
//   bun tests/tools/renumber-check.ts check <project> <answer.json> [<folder>]   AFTER the real run (and `novadev sync`), BEFORE the commit
//   bun tests/tools/renumber-check.ts compare <dry-run.json> <answer.json>        does the dry run name what the real run did?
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
//      `todo list`, `features`, `knowledge --stale` and `knowledge --drifted` say what the baseline said, the
//      number aside (when <folder> is given);
//   8. (round rev 2) the stamps — `generated`, `verified`, `stale_after` — of every concept that is not under
//      `recorded` are byte for byte as in HEAD: a page that only mentions the number is not re-stamped;
//   9. (round rev 2) every line under `unsure` is on disk as the answer says it, is the same as in HEAD (it was
//      LEFT: older than the thing renumbered, or not attributable — with two owners the whole folder name in it
//      may have followed) and really holds the old number;
//  10. (round rev 2, brought up to date in rev 3) `read` — for a feature, a batch and a todo alike. Every entry
//      with a line number is on disk as the answer says it and differs from HEAD. EVERY changed authored
//      knowledge page (not derived, not the log, not the renumbered feature's own folder) is named: its first
//      changed lines in order, and — when more of its lines changed than are listed — ONE entry with `line: 0`
//      and the text "… and N more changed line(s) in this page", with N right. The entries with a real line
//      number are at most 40 (READ_LISTED), or one per page when more than 40 pages changed; the limit is spent
//      page by page (two pages that both have lines left differ by at most one listed line), and it is spent
//      whole before any page says "more". With SEVERAL renumberings in one answer a changed line cannot be
//      given to one of them from the disk alone: then every changed page must be named by one of them, every
//      listed line must have changed, and the listed and counted lines together must cover what changed.
//  11. (round rev 4) TWO BATCHES OF ONE NAME in the checkout — a batch was renamed while the archive of the same
//      checkout has a batch of the old name (`novadev renumber batch` then rewrites only what certainly is the
//      one in todos/). No file of the archived batch changed; inside the renamed batch the old name is left
//      only in a ref to a todo of the ARCHIVED batch (its folder, or a number only it has); outside both
//      batches no full ref to a todo of the renamed batch and no short ref of a number only it has keeps the
//      old name, and every other line that still names it is under `unsure`; no ref to a todo that only the
//      archived batch has was given the new name. A changed line may have changed in SOME of its mentions only.
// `compare` reads two answers — `--dry-run` and the real run — and says where `moved`, `rewritten` (paths and
// mentions), `unsure`, `read` and `outside` differ.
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
  ['knowledge-stale', ['knowledge', '--stale']],
  ['knowledge-drifted', ['knowledge', '--drifted']],
];
type Line = { path: string; line: number; text: string };
type Item = { kind: 'feature' | 'batch' | 'todo'; from: string; to: string; moved: { from: string; to: string }[]; rewritten: { path: string; mentions?: number }[]; unsure: Line[]; read?: Line[]; outside?: string[]; recorded?: string[] };
/** How many lines an answer lists under `read` before it says "more" (READ_LISTED in src/renumber.ts). */
const READ_LISTED = 40;

const [mode, projectArg, second, third] = process.argv.slice(2);
if ((mode !== 'baseline' && mode !== 'check' && mode !== 'compare') || projectArg === undefined || second === undefined) {
  console.error('usage: renumber-check.ts baseline <project> <folder> | check <project> <answer.json> [<baseline folder>] | compare <dry-run.json> <answer.json>');
  process.exit(2);
}
if (mode === 'compare') {
  // Two answers of one renumbering: the dry run first. What only a real run can say (`recorded`) is left out.
  const read = (file: string): Item[] => JSON.parse(readFileSync(file, 'utf8')).renumbered ?? [];
  const [dry, real] = [read(projectArg), read(second)];
  let differs = 0;
  const same = (what: string, a: unknown, b: unknown, show: (x: never) => string) => {
    const [la, lb] = [(a ?? []) as never[], (b ?? []) as never[]].map((list) => list.map(show));
    const diff = [...la!.filter((x) => !lb!.includes(x)).map((x) => `- only the dry run: ${x}`), ...lb!.filter((x) => !la!.includes(x)).map((x) => `+ only the real run: ${x}`)];
    if (diff.length > 0) differs++;
    console.log(`${diff.length === 0 ? 'ok  ' : 'FAIL'} ${what}: ${la!.length} in the dry run, ${lb!.length} in the real run${diff.length === 0 ? ', the same' : ''}`);
    for (const line of diff.slice(0, 40)) console.log(`       ${line.slice(0, 260)}`);
  };
  if (dry.length !== real.length) {
    differs++;
    console.log(`FAIL the dry run answers ${dry.length} renumbering(s), the real run ${real.length}`);
  }
  for (let i = 0; i < Math.min(dry.length, real.length); i++) {
    const [d, r] = [dry[i]!, real[i]!];
    console.log(`\n${r.kind} ${r.from} → ${r.to}${d.from === r.from && d.to === r.to ? '' : `   (the dry run: ${d.from} → ${d.to})`}`);
    if (d.from !== r.from || d.to !== r.to) differs++;
    same('moved', d.moved, r.moved, (m: { from: string; to: string }) => `${m.from} → ${m.to}`);
    same('rewritten (path and mentions)', d.rewritten, r.rewritten, (f: { path: string; mentions?: number }) => `${f.path} (${f.mentions})`);
    same('unsure', d.unsure, r.unsure, (u: Line) => `${u.path}:${u.line}: ${u.text}`);
    same('read', d.read, r.read, (u: Line) => `${u.path}:${u.line}: ${u.text}`);
    same('outside', d.outside, r.outside, (o: string) => o);
  }
  console.log(differs === 0 ? '\nrenumber-check compare: the dry run names what the real run did' : `\nrenumber-check compare: ${differs} difference(s)`);
  process.exit(differs === 0 ? 0 : 1);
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

// Round rev 4 — a batch renamed while this checkout's ARCHIVE has a batch of the old name: two batches of one name.
const dirsOf = (path: string): string[] => (existsSync(join(root, path)) ? readdirSync(join(root, path)).filter((name) => lstatSync(join(root, path, name)).isDirectory()).sort() : []);
const numberOf = (folder: string): number | null => (/^(\d+)-/.test(folder) ? Number(/^(\d+)-/.exec(folder)![1]) : null);
type Twin = { item: Item; archived: string[]; theirTodos: string[]; mine: string[]; theirRef: RegExp | null; mineRef: RegExp; back: RegExp };
const sameName: Twin[] = [];
for (const item of items) {
  if (item.kind !== 'batch') continue;
  const archived = dirsOf('.novadev/archive').flatMap((year) => [`.novadev/archive/${year}/todos/${item.from}`, `.novadev/archive/${year}/${item.from}`]).filter((path) => existsSync(join(root, path)));
  if (archived.length === 0) continue;
  const theirTodos = archived.flatMap((path) => dirsOf(path));
  const mine = dirsOf(`.novadev/todos/${item.to}`);
  const [theirNumbers, myNumbers] = [theirTodos, mine].map((list) => new Set(list.map(numberOf).filter((n): n is number => n !== null)));
  // A ref that certainly means the ARCHIVED batch: one of its todo folders (that this batch does not have too), or a number only it has.
  const their = [...theirTodos.filter((folder) => !mine.includes(folder)).map(esc), ...[...theirNumbers!].filter((n) => !myNumbers!.has(n)).map((n) => `0*${n}`)];
  // A ref that certainly means the batch in todos/: one of its todo folders (that the archived batch does not have too), or a number only it has.
  const own = [...mine.filter((folder) => !theirTodos.includes(folder)).map(esc), ...[...myNumbers!].filter((n) => !theirNumbers!.has(n)).map((n) => `0*${n}`)];
  sameName.push({
    item,
    archived,
    theirTodos,
    mine,
    theirRef: their.length === 0 ? null : new RegExp(`(?<![0-9A-Za-z_-])(?:${esc(item.from)}|${esc(item.to)})/(?:${their.join('|')})(?![a-z0-9-])`),
    mineRef: new RegExp(`(?<![0-9A-Za-z_-])${esc(item.from)}/(?:${own.length === 0 ? '(?!)' : own.join('|')})(?![a-z0-9-])`),
    back: new RegExp(`(?<![0-9A-Za-z_-])${esc(item.to)}(?![0-9])`, 'g'),
  });
}
const twinOf = (item: Item): Twin | undefined => sameName.find((twin) => twin.item === item);
/** A line with every NEW batch name of a two-batch renaming put back: what it was in HEAD, when it changed in some mentions only. */
const backTwins = (line: string): string => sameName.reduce((out, twin) => out.replace(twin.back, twin.item.from), line);

// 1 — the folders
for (const item of items) {
  for (const move of item.moved) say(!existsSync(join(root, move.from)) && existsSync(join(root, move.to)), `moved: ${move.from} → ${move.to}`);
}

// 2 — no mention of the old number is left (the log entries the run wrote say "X was renumbered to Y": those name it on purpose)
const forth = (content: string, path: string) => items.reduce((out, item) => apply(out, before(path), rules(item).forth), content);
/** The same, where only the whole folder name changed and a bare number was left (two owners). */
const partly = (content: string, path: string) => items.reduce((out, item) => apply(out, before(path), rules(item).partial), content);
/**
 * Every text a line of HEAD may have become when SEVERAL renumberings ran and two owners held a number: per
 * item it is untouched, rewritten in full, or only the whole folder name in it followed.
 */
const candidates = (line: string, path: string): Set<string> => {
  let out = new Set([line]);
  for (const item of items) {
    const next = new Set(out);
    for (const text of out) {
      next.add(apply(text, path === '*' ? '*' : before(path), rules(item).forth));
      next.add(apply(text, path === '*' ? '*' : before(path), rules(item).partial));
    }
    out = next;
  }
  return out;
};
const LOG = '.novadev/knowledge/log.md';
/** The knowledge files `novadev sync` derives. */
const DERIVED_FILE = /^\.novadev\/knowledge\/(?:.*\/)?(?:index|work|tests)\.md$/;
const logWas = new Set([...forth(atHead(LOG) ?? '', LOG).split('\n'), ...partly(atHead(LOG) ?? '', LOG).split('\n')]);
const logAdded = (text.get(LOG) ?? '').split('\n').filter((line) => line.trim() !== '' && !logWas.has(line));
for (const item of items) {
  const unsure = new Set(item.unsure.map((u) => `${u.path}:${u.line}`));
  const left: string[] = [];
  // Another feature folder with the old id: what is under it (and under its test task) is its own, and so is a line that names its folder.
  const oldId = /^FEAT-\d+/.exec(item.from)?.[0];
  const twins = item.kind === 'feature' ? readdirSync(join(root, '.novadev/knowledge/features')).filter((name) => name.startsWith(`${oldId}-`)) : [];
  const theirs = (path: string, line: string) => twins.some((twin) => path.startsWith(`.novadev/knowledge/features/${twin}/`) || path.includes(`/totest/${twin}/`) || line.includes(twin));
  // What `novadev renumber` leaves alone by design (src/renumber.ts: the deployed playbooks, the metrics snapshot,
  // novadev.json), and a line of a derived index that `novadev sync` wrote back from one of those (a folder's
  // description in novadev.json): counted, not failed.
  let byDesign = 0;
  const twin = twinOf(item);
  let archivedOwn = 0;
  for (const [path, content] of text) {
    const leftOut = /^\.novadev\/(skills|metrics)\//.test(path) || path === '.novadev/novadev.json';
    const derivedThen = /^\.novadev\/knowledge\/(?:.*\/)?index\.md$/.test(path) ? new Set((atHead(before(path)) ?? '').split('\n')) : null;
    content.split('\n').forEach((line, index) => {
      if (path === LOG && logAdded.includes(line)) return;
      if (theirs(path, line)) return;
      if (!rules(item).old.some((re) => new RegExp(re.source).test(line)) || unsure.has(`${path}:${index + 1}`)) return;
      if (twin !== undefined) {
        // The archived batch keeps its name: its own files, and — anywhere — a line whose every mention of the old
        // name is a ref to one of ITS todos.
        if (twin.archived.some((folder) => path.startsWith(`${folder}/`))) return void archivedOwn++;
        const rest = twin.theirRef === null ? line : line.replace(new RegExp(twin.theirRef.source, 'g'), '');
        if (!rules(item).old.some((re) => new RegExp(re.source).test(rest))) return void archivedOwn++;
      }
      if (leftOut || derivedThen?.has(line)) byDesign++;
      else left.push(`${path}:${index + 1}: ${line.trim()}`);
    });
  }
  if (byDesign > 0) console.log(`info ${byDesign} line(s) name the old number in files renumber leaves alone by design (skills/, metrics/, novadev.json) or in a derived index line written from them`);
  if (twin !== undefined) console.log(`info two batches of one name here: ${item.from} is also ${twin.archived.join(', ')} (${twin.theirTodos.join(', ') || 'no todo'}) — ${archivedOwn} line(s) keep the old name as the archived batch's own (its files, or a ref to one of its todos)`);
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
  // Two batches of one name: only SOME mentions of a line follow. Such a line is HEAD's once the new name is put back.
  const added = now.filter((line) => !allowed.has(line) && !(sameName.length > 0 && then.includes(backTwins(line))));
  const kept = new Set(sameName.length > 0 ? [...now, ...now.map(backTwins)] : now);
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
// A derived file is written anew by `novadev sync`: it may be as in HEAD again (an index line that comes from novadev.json).
const untouched = [...named].filter((path) => !changed.has(path) && !DERIVED_FILE.test(path));
say(untouched.length === 0, `${untouched.length} file(s) under "rewritten" that are the same as in HEAD`, untouched);
say(lostStamps.length === 0, `${lostStamps.length} "verified" stamp(s) lost`, lostStamps);
const recorded = items.flatMap((item) => item.recorded ?? []);
const updates = logAdded.filter((line) => line.startsWith('* **Update**'));
const perConcept = recorded.map((concept) => `${concept}: ${updates.filter((line) => line.includes(`](${concept})`)).length}`);
say(perConcept.every((line) => line.endsWith(': 1')) && logAdded.filter((line) => !line.startsWith('## ')).length === recorded.length, `the log gained ${updates.length} "Update" entr(ies) for ${recorded.length} recorded concept(s)`, perConcept.filter((line) => !line.endsWith(': 1')));

// 8 — the stamps of every concept the run did not record: a page that only mentions the number keeps who wrote it and when it is due
const KNOWLEDGE = '.novadev/knowledge/';
const stampsOf = (content: string): string => {
  const lines = (content.startsWith('---\n') ? content.slice(4).split('\n---')[0]! : '').split('\n');
  const out: string[] = [];
  lines.forEach((line, at) => {
    if (/^(generated|stale_after):/.test(line)) out.push(line);
    if (/^verified:/.test(line)) {
      out.push(line);
      for (let next = at + 1; next < lines.length && /^\s+\S/.test(lines[next]!); next++) out.push(lines[next]!);
    }
  });
  return out.join('\n');
};
const recordedPaths = new Set(recorded.map((concept) => `${KNOWLEDGE}${concept}`));
const restamped: string[] = [];
let concepts = 0;
for (const [path, content] of text) {
  if (!path.startsWith(KNOWLEDGE) || !path.endsWith('.md') || recordedPaths.has(path)) continue;
  const was = atHead(before(path));
  if (was === null) continue;
  concepts++;
  if (stampsOf(was) !== stampsOf(content)) restamped.push(`${path}:`, ...stampsOf(was).split('\n').map((l) => `  - ${l}`), ...stampsOf(content).split('\n').map((l) => `  + ${l}`));
}
say(restamped.length === 0, `the stamps (generated, verified, stale_after) of ${concepts} concept(s) not under "recorded" are as in HEAD (${recorded.length} recorded: ${recorded.join(', ') || 'none'})`, restamped);
console.log(`info the log's new lines, verbatim (${logAdded.length}):`);
for (const line of logAdded) console.log(`       ${line.slice(0, 400)}`);

// 9 — "unsure": each line is on disk as answered, was LEFT (the same as in HEAD) and holds the old number
// 10 — "read": each line is on disk as answered and changed; every changed line of an authored knowledge page is listed
const cut = (line: string) => line.trim().slice(0, 200);
/** The bare old number of an item, as text: `FEAT-0026`, the batch, `<batch>/02`. */
const oldNumberOf = (item: Item): string => (item.kind === 'feature' ? /^FEAT-\d+/.exec(item.from)![0] : item.kind === 'batch' ? item.from : `${item.from.split('/')[0]}/${/^\d+/.exec(item.from.split('/')[1]!)![0]}`);
items.forEach((item, index) => {
  const wrongUnsure: string[] = [];
  for (const u of item.unsure) {
    const path = later(u.path, index);
    const now = text.get(path)?.split('\n')[u.line - 1];
    const then = atHead(before(path))?.split('\n') ?? [];
    if (now === undefined || cut(now) !== u.text) wrongUnsure.push(`${u.path}:${u.line}: on disk it is not the line answered — ${now === undefined ? '(no such line)' : cut(now)}`);
    // With two owners of the number a line may have had the WHOLE name rewritten (`<batch>/02-x` → `<batch>/03-x`) and
    // still hold the bare number nobody could attribute: that line is under "unsure" too.
    // … and with two BATCHES of one name (round rev 4) a full ref to one of the renamed batch's todos in the same line followed.
    else if (!then.includes(now) && !then.some((line) => line.includes(oldNumberOf(item)) && candidates(line, path).has(now)) && !(twinOf(item) !== undefined && then.includes(backTwins(now)))) wrongUnsure.push(`${u.path}:${u.line}: not a line of HEAD — it was changed, not left: ${cut(now)}`);
    else if (!rules(item).old.some((re) => new RegExp(re.source).test(now))) wrongUnsure.push(`${u.path}:${u.line}: does not hold the old number: ${cut(now)}`);
  }
  if (item.unsure.length > 0) say(wrongUnsure.length === 0, `${item.kind} ${item.from}: the ${item.unsure.length} line(s) under "unsure" are on disk, unchanged since HEAD, and hold the old number`, wrongUnsure);
  const listed = (item.read ?? []).filter((r) => r.line !== 0);
  const wrongRead: string[] = [];
  for (const r of listed) {
    const path = later(r.path, index);
    const now = text.get(path)?.split('\n')[r.line - 1];
    const then = atHead(before(path))?.split('\n')[r.line - 1];
    if (now === undefined || cut(now) !== r.text) wrongRead.push(`${r.path}:${r.line}: on disk it is not the line answered — ${now === undefined ? '(no such line)' : cut(now)}`);
    else if (now === then) wrongRead.push(`${r.path}:${r.line}: the same as in HEAD — it did not change: ${cut(now)}`);
  }
  if (item.read !== undefined) say(wrongRead.length === 0, `${item.kind} ${item.from}: the ${listed.length} line(s) under "read" are on disk and differ from HEAD${listed.length < item.read.length ? ` (and ${item.read.length - listed.length} entr(ies) with line 0 say how many more)` : ''}`, wrongRead);
});
// Every changed line of an authored knowledge page — not derived, not the log, not the folder of a renumbered feature, not a recorded concept's stamps.
const own = items.flatMap((item) => (item.kind === 'feature' ? item.moved.map((move) => later(move.to, items.indexOf(item))) : []));
const changedLines: string[] = [];
for (const [path, content] of text) {
  if (!path.startsWith(KNOWLEDGE) || !/\.(md|txt|json|ya?ml)$/i.test(path) || DERIVED_FILE.test(path) || path === LOG || own.some((folder) => path.startsWith(`${folder}/`))) continue;
  const then = atHead(before(path))?.split('\n');
  if (then === undefined) continue;
  content.split('\n').forEach((line, at) => {
    if (line !== then[at]) changedLines.push(`${path}:${at + 1}: ${cut(line)}`);
  });
}
// `read` since round rev 3: every changed page named, the limit spent page by page, `line: 0` counts the rest.
const MORE = /^… and (\d+) more changed line\(s\) in this page$/;
const changedByPage = new Map<string, string[]>();
for (const line of changedLines) {
  const path = line.slice(0, line.indexOf(':'));
  changedByPage.set(path, [...(changedByPage.get(path) ?? []), line]);
}
const readWrong: string[] = [];
const perItem = items.map((item, index) => {
  const pages = new Map<string, { listed: string[]; more: number[]; bad: string[] }>();
  for (const r of item.read ?? []) {
    const path = later(r.path, index);
    const page = pages.get(path) ?? { listed: [], more: [], bad: [] };
    if (r.line === 0) {
      const count = MORE.exec(r.text);
      if (count === null) page.bad.push(`${path}: an entry with line 0 that does not say how many more lines changed: ${r.text}`);
      else page.more.push(Number(count[1]));
    } else page.listed.push(`${path}:${r.line}: ${r.text}`);
    pages.set(path, page);
  }
  return pages;
});
const withRead = items.filter((item) => item.read !== undefined).length;
let listedTotal = 0;
if (items.length === 1) {
  const pages = perItem[0]!;
  const item = items[0]!;
  for (const [path, changedHere] of changedByPage) {
    const page = pages.get(path);
    if (page === undefined || page.listed.length === 0) {
      readWrong.push(`${path}: ${changedHere.length} changed line(s), and "read" does not name the page — the first: ${changedHere[0]}`);
      continue;
    }
    const first = changedHere.slice(0, page.listed.length);
    if (JSON.stringify(first) !== JSON.stringify(page.listed)) readWrong.push(`${path}: "read" does not list the page's FIRST ${page.listed.length} changed line(s), in order — listed: ${page.listed.map((l) => l.slice(path.length + 1, path.length + 8)).join(' ')}; changed: ${changedHere.slice(0, page.listed.length + 2).map((l) => l.slice(path.length + 1, path.length + 8)).join(' ')}`);
    const rest = changedHere.length - page.listed.length;
    if (rest > 0 && (page.more.length !== 1 || page.more[0] !== rest)) readWrong.push(`${path}: ${changedHere.length} line(s) changed, ${page.listed.length} are listed — the entry with line 0 should say ${rest} more; it says: ${page.more.length === 0 ? '(no such entry)' : page.more.join(', ')}`);
    if (rest <= 0 && page.more.length > 0) readWrong.push(`${path}: every changed line is listed, and an entry with line 0 still says ${page.more.join(', ')} more`);
  }
  for (const [path, page] of pages) {
    readWrong.push(...page.bad);
    if (!changedByPage.has(path)) readWrong.push(`${path}: under "read", and no line of it differs from HEAD (or it is not an authored knowledge page)`);
  }
  listedTotal = [...pages.values()].reduce((sum, page) => sum + page.listed.length, 0);
  const limit = Math.max(READ_LISTED, changedByPage.size);
  if (listedTotal > limit) readWrong.push(`"read" lists ${listedTotal} line(s) with a line number: more than the limit of ${READ_LISTED}${changedByPage.size > READ_LISTED ? ` (${changedByPage.size} pages changed: one line each)` : ''}`);
  // Spent page by page: among the pages that still have lines left, nobody got two more than another; and the limit is spent whole first.
  const short = [...changedByPage].filter(([path, changedHere]) => changedHere.length > (pages.get(path)?.listed.length ?? 0)).map(([path]) => pages.get(path)?.listed.length ?? 0);
  if (short.length > 0 && Math.max(...short) - Math.min(...short) > 1) readWrong.push(`the limit is not spent page by page: pages that have more changed lines list between ${Math.min(...short)} and ${Math.max(...short)} line(s)`);
  if (short.length > 0 && listedTotal < limit) readWrong.push(`a page says "more" though only ${listedTotal} of ${limit} line(s) are listed`);
  if (changedLines.length > 0 && item.read === undefined) readWrong.push(`the answer of this ${item.kind} has no "read" key, and ${changedLines.length} line(s) of authored knowledge pages changed`);
} else {
  // Several renumberings in one answer: together they must name every changed page and account for every changed line.
  for (const [path, changedHere] of changedByPage) {
    const named = perItem.map((pages) => pages.get(path)).filter((page) => page !== undefined && page.listed.length > 0);
    if (named.length === 0) {
      readWrong.push(`${path}: ${changedHere.length} changed line(s), and no renumbering's "read" names the page — the first: ${changedHere[0]}`);
      continue;
    }
    const listed = new Set(named.flatMap((page) => page!.listed));
    const counted = named.reduce((sum, page) => sum + page!.more.reduce((a, b) => a + b, 0), 0);
    if (listed.size + counted < changedHere.length) readWrong.push(`${path}: ${changedHere.length} line(s) changed; the renumberings list ${listed.size} and count ${counted} more — fewer than changed`);
  }
  perItem.forEach((pages, index) => {
    const n = [...pages.values()].reduce((sum, page) => sum + page.listed.length, 0);
    listedTotal += n;
    if (n > Math.max(READ_LISTED, pages.size)) readWrong.push(`${items[index]!.kind} ${items[index]!.from}: "read" lists ${n} line(s) with a line number: more than the limit of ${READ_LISTED}`);
    for (const [path, page] of pages) {
      readWrong.push(...page.bad);
      if (!changedByPage.has(path)) readWrong.push(`${path}: under "read" of ${items[index]!.from}, and no line of it differs from HEAD`);
    }
  });
}
say(
  readWrong.length === 0,
  `${changedLines.length} changed line(s) in ${changedByPage.size} authored knowledge page(s); "read" (${withRead} of ${items.length} renumbering(s) answer it) lists ${listedTotal} with a line number and names ${new Set(perItem.flatMap((pages) => [...pages.keys()])).size} page(s); every changed page is named, and each "N more" is right`,
  readWrong,
);
const longest = [...changedByPage].sort((x, y) => y[1].length - x[1].length).slice(0, 3);
if (longest.length > 0) console.log(`info the pages with most changed lines: ${longest.map(([path, list]) => `${path} (${list.length})`).join(', ')}`);

// 11 — two batches of one name: what followed is what certainly was the batch in todos/, and the archived batch is untouched
for (const twin of sameName) {
  const { item } = twin;
  const unsure = new Set(item.unsure.map((u) => `${u.path}:${u.line}`));
  const touched = [...changed].filter((path) => twin.archived.some((folder) => path.startsWith(`${folder}/`)));
  const goneThere = sh('git', ['ls-files', ...twin.archived]).stdout.split('\n').filter((path) => path !== '' && !existsSync(join(root, path)));
  say(touched.length + goneThere.length === 0, `${item.from} (archived): ${touched.length} of its file(s) changed, ${goneThere.length} are gone — the archived batch must be byte for byte as in HEAD`, [...touched, ...goneThere]);
  const oldName = new RegExp(`(?<![0-9A-Za-z_-])${esc(item.from)}(?![0-9])`);
  const ownFolder = `.novadev/todos/${item.to}/`;
  const [leftInside, leftRefs, notListed, wronglyNew]: string[][] = [[], [], [], []];
  for (const [path, content] of text) {
    if (twin.archived.some((folder) => path.startsWith(`${folder}/`)) || /^\.novadev\/(skills|metrics)\//.test(path) || path === '.novadev/novadev.json') continue;
    content.split('\n').forEach((line, index) => {
      const at = `${path}:${index + 1}: ${line.trim().slice(0, 200)}`;
      if (twin.theirRef !== null && new RegExp(`(?<![0-9A-Za-z_-])${esc(item.to)}/`).test(line)) {
        // The new name before a todo that only the ARCHIVED batch has: a ref that was not this batch's to take.
        const their = new RegExp(twin.theirRef.source.replace(`(?:${esc(item.from)}|${esc(item.to)})`, esc(item.to)));
        if (their.test(line) && !(path === LOG && logAdded.includes(line))) wronglyNew.push(at);
      }
      if (!oldName.test(line) || (path === LOG && logAdded.includes(line))) return;
      const rest = twin.theirRef === null ? line : line.replace(new RegExp(twin.theirRef.source, 'g'), '');
      if (!oldName.test(rest)) return; // every mention is a ref to a todo of the archived batch
      if (path.startsWith(ownFolder)) leftInside.push(at);
      else if (twin.mineRef.test(rest)) leftRefs.push(at);
      else if (!unsure.has(`${path}:${index + 1}`)) notListed.push(at);
    });
  }
  say(leftInside.length === 0, `${item.to}: ${leftInside.length} line(s) of the renamed batch's own files still name ${item.from} where it is not a ref to a todo of the archived batch`, leftInside);
  say(leftRefs.length === 0, `${item.to}: ${leftRefs.length} line(s) outside it still name one of its todos by the old batch (a full ref, or the short ref of a number only it has)`, leftRefs);
  say(notListed.length === 0, `${item.from}: ${notListed.length} line(s) outside both batches still name it and are not under "unsure"`, notListed);
  say(wronglyNew.length === 0, `${item.to}: ${wronglyNew.length} line(s) give the NEW name to a todo that only the archived batch has`, wronglyNew);
}

// 4 — nothing outside .novadev/
const outside = sh('git', ['status', '--porcelain']).stdout.split('\n').filter((line) => line !== '' && !line.slice(3).replace(/^"/, '').startsWith('.novadev/'));
say(outside.length === 0, `${outside.length} change(s) outside .novadev/`, outside);

// 6 — work.md: the same todos and commits
const twoOwners = items.some((item) => item.kind === 'feature' && readdirSync(join(root, '.novadev/knowledge/features')).some((name) => name.startsWith(`${/^FEAT-\d+/.exec(item.from)![0]}-`)));
for (const path of files.filter((file) => /\/features\/[^/]+\/work\.md$/.test(file))) {
  const was = atHead(before(path));
  const rows = (content: string) => content.split('\n').filter((line) => line.startsWith('- `')).sort();
  if (was === null) continue;
  const [now, then] = [rows(text.get(path)!), rows(forth(was, path))];
  if (JSON.stringify(now) === JSON.stringify(then)) continue;
  // Two features held one id: each work.md listed the todos of both. After the cure each lists its own — fewer rows, none new.
  const split = twoOwners && now.every((row) => [...new Set(rows(was).flatMap((line) => [...candidates(line, path)]))].includes(row));
  if (split) console.log(`info ${path}: lists ${now.length} of the ${then.length} row(s) it had — two features held one id, each now lists its own: ${now.join(' | ')}`);
  else say(false, `${path}: its todos and commits changed`, [`before: ${then.join(' | ')}`, `after:  ${now.join(' | ')}`]);
}
console.log(`info work.md of ${files.filter((file) => /\/features\/[^/]+\/work\.md$/.test(file)).length} feature(s) compared with HEAD (todos and commits)`);

// 7 — what novadev says now
const sync = novadev(['sync']);
say(!/PROBLEMS/.test(sync), '`novadev sync` lists no PROBLEMS', sync.split('\n').filter((line) => /✗/.test(line)));
say(!/since the last commit/.test(sync), '`novadev sync` has no "since the last commit" action', sync.split('\n').filter((line) => /since the last commit/.test(line)));
if (third !== undefined) {
  for (const [name, args] of SAID) {
    const now = novadev(args);
    // A line of the baseline is still said when ANY text it may have become is said now (with two owners of a
    // number the other owner's lines keep the old one).
    const [a, b] = [now.split('\n'), readFileSync(join(third, `${name}.txt`), 'utf8').split('\n')];
    const becomes = b.map((line) => candidates(line, '*'));
    const allowed = new Set(becomes.flatMap((set) => [...set]));
    const diff = [...b.filter((_, at) => ![...becomes[at]!].some((text) => a.includes(text))).map((l) => `- ${l}`), ...a.filter((line) => !allowed.has(line)).map((l) => `+ ${l}`)];
    // A renumbering that CURES a clash: the baseline's lines about the number held twice are gone, and with them
    // the count of problems and the exit code. That is the cure, not a difference to fail on.
    const HELD = /the merge would leave one number with two owners|the merge would leave one name with two batches|already exists — this name is taken|duplicate id FEAT-|share the number|must be renumbered before both are merged/;
    const cured = diff.filter((line) => line.startsWith('- ') && HELD.test(line));
    const rest = diff.filter((line) => !cured.includes(line) && !/^[-+] (exit \d+|PROBLEMS \(\d+\):|problems \(\d+\):|notes \(\d+\):|NEXT ACTIONS — you \(\d+\):|sync --check: ✗ \d+ problem\(s\)|doctor: .*|)$/.test(line));
    if (cured.length > 0) {
      // What else differs after a cure is a consequence of it (a count, a note that was said for both owners): printed to be read.
      console.log(`ok   \`novadev ${args.join(' ')}\`: the ${cured.length} line(s) of the baseline about a number held twice are gone — cured (${now.split('\n')[0]}); ${rest.length === 0 ? 'nothing else differs' : `${rest.length} other line(s) differ — read them:`}`);
      for (const line of rest.slice(0, 20)) console.log(`       ${line.slice(0, 260)}`);
      continue;
    }
    say(diff.length === 0, `\`novadev ${args.join(' ')}\` says what it said before, the number aside (${now.split('\n')[0]})`, diff);
  }
}
console.log(failed === 0 ? '\nrenumber-check: every check passed' : `\nrenumber-check: ${failed} check(s) FAILED`);
process.exit(failed === 0 ? 0 : 1);
