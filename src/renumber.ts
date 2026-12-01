// `novadev renumber …` — give a feature, a batch or a todo another number, and rewrite every reference to it.
//
//   novadev renumber feature <FEAT-NNNN-slug> [--to <FEAT-MMMM>] [--by <actor>] [--dry-run]
//   novadev renumber batch <YYYY-MM-DD_N> [--to <YYYY-MM-DD_M>] [--by <actor>] [--dry-run]
//   novadev renumber todo <batch>/<NN-slug> [--to <NN>] [--by <actor>] [--dry-run]
//   novadev renumber clashes [--by <actor>] [--dry-run]     every number of this branch that the default branch gave to something else
//
// It lives in the CLI rather than in a playbook's prose because a number is written in many places — the
// folder, the id inside it, `**Feature:**` and `**Test:**` lines, a test task's folder and its archived
// rounds, "do after" links, the knowledge log, memories and wiki pages — and a renumbering done by hand
// misses one, which `novadev sync` then reports as a broken link, or worse, does not.
//
// The rules:
//   - without `--to` the new number is the next one nobody in the clone holds (numbers.ts); a number that is
//     taken — here, in another worktree, on a local branch — is refused;
//   - every text file under `.novadev/` is rewritten, the archive and the knowledge log included: a reference
//     is an id, and the id changed. Nothing outside `.novadev/` is touched; tracked files there that name the
//     old feature id are listed under `outside`, for a person or an agent to read;
//   - WHERE A NUMBER HAS TWO OWNERS IN THIS CHECKOUT (the clash was merged already) a bare `FEAT-0001` or
//     `<batch>/01` cannot be told apart by its text. Then only what certainly belongs to the renumbered one
//     is rewritten — its own folders, and for a feature the todos that name its test task or that its
//     feature.md names — and every other line that holds the bare number is listed under `unsure`, untouched.
//     So renumber on the branch, BEFORE the merge, where the number still means one thing;
//   - the locks this worktree holds on the batch or the todo follow it (working.md moves with the folder; the
//     registry entry is rewritten). A lock in another worktree is that worktree's: it is left as it is;
//   - a wiki page, a memory or a feature whose text changed is a concept that changed: with `--by <actor>`
//     the command records an "update" for each in the knowledge log (who renumbered, and what); without it
//     `novadev sync` lists them until somebody does;
//   - `--dry-run` changes nothing and answers what would change.
//
// It answers JSON on stdout, and errors as `{ "error": … }` with a non-zero exit. Derived files (work.md,
// tests.md, the indexes, completed.md) are rewritten like any text and then made right by `novadev sync`:
// `next` in the answer says so.
import { existsSync, lstatSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesMentioning } from './git.ts';
import { authoredConcepts, listConcepts } from './knowledge.ts';
import { MAX_EVENTS, parseEvents, recordEvents } from './knowledge-log.ts';
import {
  BATCH_RE,
  FEATURE_DOC,
  FEATURE_ID_RE,
  RECORD_CONFIRMED,
  RECORD_NEEDSTEST,
  RECORD_TESTSKIPPED,
  ROOT_DIR_NAME,
  TEST_PLAN_FILE,
  csvList,
  isDirectory,
  listAllTodos,
  listDirs,
  novadevDir,
  readField,
  readFrontmatter,
  requireProjectRoot,
} from './lib.ts';
import { type Place, featureIdOf, freeBatchName, freeFeatureId, freeTodoNumber, holdingsHere, numberClashes, otherPlaces, todoNumber } from './numbers.ts';
import { registryLocks, removeRegistryEntry, samePlace, worktreeAt, writeRegistryLock, writeRegistryWorktree } from './registry.ts';
import { resolveActor } from './todo-meta.ts';

const USAGE =
  'usage: novadev renumber feature <FEAT-NNNN-slug> [--to <FEAT-MMMM>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber batch <YYYY-MM-DD_N> [--to <YYYY-MM-DD_M>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber todo <batch>/<NN-slug> [--to <NN>] [--by <actor>] [--dry-run]\n' +
  '       novadev renumber clashes [--by <actor>] [--dry-run]';

/** The files a reference can be written in. Anything else under `.novadev/` (a screenshot, an archive) is left alone. */
const TEXT_FILE = /\.(md|txt|json|ya?ml)$/i;
/** Folders at the top of `.novadev/` that hold no reference: the deployed playbooks, the metrics snapshot. */
const WITHOUT_REFERENCES = new Set(['skills', 'metrics']);
/** How many files outside `.novadev/` are named in the answer; more are counted, not listed. */
const OUTSIDE_LISTED = 20;
const SYNC_NEXT = 'Run `novadev sync`: it rewrites the derived files (work.md, tests.md, the indexes, completed.md).';
const RECORD_NEXT =
  'Record the change of each concept `novadev sync` lists (`novadev knowledge log`, event "update") — a wiki page, a memory or a feature whose text now says the new number. With `--by <actor>` this command records them itself.';
/** The knowledge files `novadev sync` writes anew: a number left in one is not a line somebody must read. */
const DERIVED_KNOWLEDGE = /^\.novadev\/knowledge\/(?:.*\/)?(?:index|work|tests)\.md$/;

/** One folder that moved, both as paths relative to the project root. */
export type Moved = { from: string; to: string };
/** One line that holds the old number where novadev could not tell whose it is. Nothing was changed there. */
export type Unsure = { path: string; line: number; text: string };

export type Renumbered = {
  kind: 'feature' | 'batch' | 'todo';
  from: string;
  to: string;
  moved: Moved[];
  /** The files whose text changed, with how many mentions each held — as paths after the move. */
  rewritten: { path: string; mentions: number }[];
  unsure: Unsure[];
  /** Tracked files outside `.novadev/` that name the old feature id (a feature only). */
  outside?: string[];
  /** The concepts whose change the command recorded in the knowledge log (with `--by`). */
  recorded?: string[];
  /** What is left for whoever ran it, in order. */
  next: string[];
};

export type RenumberOptions = { to?: string; dryRun?: boolean; /** Who renumbers: an actor, already checked (`resolveActor`). */ by?: string };

// ---------------------------------------------------------------------------
// The text of the tree, held in memory: every pass counts, and nothing is written until all passed
// ---------------------------------------------------------------------------

/** One text file: where it is now (relative to the project root), what it holds, and what it will hold. */
type Doc = { path: string; text: string; next: string; mentions: number };

function textFiles(nd: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, top: boolean) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        if (!(top && WITHOUT_REFERENCES.has(name))) walk(path, false);
      } else if (TEXT_FILE.test(name) && !(top && name === 'novadev.json')) {
        out.push(path);
      }
    }
  };
  walk(nd, true);
  return out;
}

function load(root: string): Doc[] {
  return textFiles(novadevDir(root)).map((path) => {
    const text = readFileSync(path, 'utf8');
    return { path: path.slice(root.length + 1), text, next: text, mentions: 0 };
  });
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replace every match of `token` in the docs `only` allows (all of them when it is left out). */
function replaceIn(docs: readonly Doc[], token: RegExp, to: string, only?: (doc: Doc) => boolean): void {
  for (const doc of docs) {
    if (only !== undefined && !only(doc)) continue;
    doc.next = doc.next.replace(token, () => {
      doc.mentions += 1;
      return to;
    });
  }
}

/** The lines that still hold `token`, in the docs `skip` does not exclude. */
function linesWith(docs: readonly Doc[], token: RegExp, skip: (doc: Doc) => boolean, moves: readonly Moved[]): Unsure[] {
  const out: Unsure[] = [];
  const one = new RegExp(token.source, token.flags.replace('g', ''));
  for (const doc of docs) {
    if (skip(doc)) continue;
    if (DERIVED_KNOWLEDGE.test(doc.path)) continue;
    doc.next.split('\n').forEach((text, index) => {
      if (one.test(text)) out.push({ path: after(doc.path, moves), line: index + 1, text: text.trim().slice(0, 200) });
    });
  }
  return out;
}

/** Where a path is once the folders moved. */
function after(path: string, moves: readonly Moved[]): string {
  let out = path;
  for (const move of moves) {
    if (out === move.from || out.startsWith(`${move.from}/`)) out = move.to + out.slice(move.from.length);
  }
  return out;
}

const under = (path: string, folder: string): boolean => path === folder || path.startsWith(`${folder}/`);

/** Move the folders, then write every file whose text changed — or, on a dry run, only say what would. */
function finish(root: string, docs: readonly Doc[], moves: readonly Moved[], dryRun: boolean): Renumbered['rewritten'] {
  if (!dryRun) for (const move of moves) renameSync(join(root, move.from), join(root, move.to));
  const rewritten: Renumbered['rewritten'] = [];
  for (const doc of docs) {
    if (doc.next === doc.text) continue;
    const path = after(doc.path, moves);
    if (!dryRun) writeFileSync(join(root, path), doc.next);
    rewritten.push({ path, mentions: doc.mentions });
  }
  return rewritten;
}

/**
 * Record the renumbering in the knowledge log: an "update" for every concept whose text changed — the
 * renumbered feature itself with `own`, a page that only mentions the number with `mention`. Returns
 * the concepts it recorded. Nothing without `by`, and nothing on a dry run.
 */
function record(root: string, result: Renumbered, opts: RenumberOptions, notes: { own?: { path: string; note: string }; mention: string }): void {
  if (opts.by === undefined || opts.dryRun === true) {
    if (opts.by === undefined) result.next.unshift(RECORD_NEXT);
    return;
  }
  const nd = novadevDir(root);
  const prefix = `${ROOT_DIR_NAME}/knowledge/`;
  const changed = new Set(result.rewritten.map((file) => file.path).filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length)));
  const concepts = authoredConcepts(listConcepts(nd)).map((concept) => concept.path).filter((path) => changed.has(path));
  for (let i = 0; i < concepts.length; i += MAX_EVENTS) {
    const events = concepts.slice(i, i + MAX_EVENTS).map((path) => ({ path, event: 'update', by: opts.by, note: path === notes.own?.path ? notes.own.note : notes.mention }));
    recordEvents(root, nd, parseEvents(root, nd, { events }));
  }
  result.recorded = concepts;
}

// ---------------------------------------------------------------------------
// A feature
// ---------------------------------------------------------------------------

/** The test task folders in `totest/` and in the archive, as paths relative to the project root, by task id. */
function testTaskFolders(nd: string): { id: string; path: string }[] {
  const out = listDirs(join(nd, 'totest')).map((id) => ({ id, path: `${ROOT_DIR_NAME}/totest/${id}` }));
  for (const year of listDirs(join(nd, 'archive'))) {
    for (const id of listDirs(join(nd, 'archive', year, 'totest'))) out.push({ id, path: `${ROOT_DIR_NAME}/archive/${year}/totest/${id}` });
  }
  return out;
}

/**
 * The todo folders that certainly belong to the feature in `folder`: the ones its feature.md names, the
 * ones its test task's plan lists, and the ones whose gate or confirmation names that task. Asked only
 * when another feature here carries the same id, and a `**Feature:** FEAT-0001` line alone says nothing.
 */
function todosOf(root: string, nd: string, folder: string): string[] {
  const all = listAllTodos(nd);
  const named = new Set<string>();
  const add = (ref: string) => {
    const hit = all.find((todo) => todo.ref === ref) ?? onlyOne(all.filter((todo) => `${todo.batch}/${todoNumber(todo.todo) ?? ''}` === ref));
    if (hit !== null && hit !== undefined) named.add(hit.dir.slice(root.length + 1));
  };
  const featureText = readFileSync(join(nd, 'knowledge', 'features', folder, FEATURE_DOC), 'utf8');
  for (const match of featureText.matchAll(/\d{4}-\d{2}-\d{2}_\d+\/[0-9a-z][a-z0-9-]*/g)) add(match[0]);
  for (const task of testTaskFolders(nd)) {
    if (task.id !== folder) continue;
    const plans = [join(root, task.path, TEST_PLAN_FILE), ...listDirs(join(root, task.path)).map((round) => join(root, task.path, round, TEST_PLAN_FILE))];
    for (const plan of plans) for (const ref of csvList(existsSync(plan) ? readFrontmatter(plan)?.todos : undefined)) add(ref);
  }
  for (const todo of all) {
    for (const record of [RECORD_NEEDSTEST, RECORD_CONFIRMED, RECORD_TESTSKIPPED]) {
      const path = join(todo.dir, record);
      if (existsSync(path) && readField(readFileSync(path, 'utf8'), 'Test') === folder) named.add(todo.dir.slice(root.length + 1));
    }
  }
  return [...named];
}

const onlyOne = <T>(list: readonly T[]): T | null => (list.length === 1 ? list[0]! : null);

export function renumberFeature(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root)): Renumbered {
  const nd = novadevDir(root);
  const here = holdingsHere(nd);
  const name = raw.replace(/\/+$/, '').split('/').pop() ?? '';
  let folder = name;
  if (FEATURE_ID_RE.test(name)) {
    const holders = here.features.filter((f) => featureIdOf(f) === name);
    if (holders.length > 1) throw new Error(`${name} is ${holders.length} features here: ${holders.join(', ')}. Name the one to renumber by its folder.`);
    folder = holders[0] ?? name;
  }
  if (!here.features.includes(folder)) throw new Error(`No feature "${raw}" in knowledge/features/ — name it by its folder, like FEAT-0007-magic-link.`);
  const id = featureIdOf(folder)!;
  const slug = folder.slice(id.length + 1);
  const to = opts.to ?? freeFeatureId(root, places);
  if (!FEATURE_ID_RE.test(to)) throw new Error(`--to must be a feature id like FEAT-0007 — not "${to}".`);
  if (to === id) throw new Error(`${folder} already has the id ${to}.`);
  const holder = here.features.find((f) => featureIdOf(f) === to);
  if (holder !== undefined) throw new Error(`${to} is taken here: ${holder}. Leave --to out, and novadev takes the next free id.`);
  const elsewhere = places.find((place) => place.features.some((f) => featureIdOf(f) === to));
  if (elsewhere !== undefined) throw new Error(`${to} is taken ${elsewhere.where}: ${elsewhere.features.find((f) => featureIdOf(f) === to)}. Leave --to out, and novadev takes the next free id.`);

  const next = `${to}-${slug}`;
  const twins = here.features.filter((f) => f !== folder && featureIdOf(f) === id);
  const alone = twins.length === 0;
  // A test task is named after its feature: with one owner of the id every task of that id follows; with two,
  // only the task that carries this feature's whole folder name.
  const tasks = testTaskFolders(nd).filter((task) => (alone ? task.id === id || task.id.startsWith(`${id}-`) : task.id === folder));
  const moves: Moved[] = [
    { from: `${ROOT_DIR_NAME}/knowledge/features/${folder}`, to: `${ROOT_DIR_NAME}/knowledge/features/${next}` },
    ...tasks.map((task) => ({ from: task.path, to: `${task.path.slice(0, task.path.length - task.id.length)}${to}${task.id.slice(id.length)}` })),
  ];

  const docs = load(root);
  let unsure: Unsure[] = [];
  if (alone) {
    // `FEAT-0001` and everything that starts with it — the folder, the task — in one pass.
    replaceIn(docs, new RegExp(`(?<![A-Za-z0-9])${escape(id)}(?![0-9])`, 'g'), to);
  } else {
    replaceIn(docs, new RegExp(`(?<![A-Za-z0-9])${escape(folder)}(?![a-z0-9-])`, 'g'), next);
    // The bare id, but never as the start of the other feature's folder name: that one names the other.
    const others = twins.map((twin) => escape(twin.slice(id.length + 1))).join('|');
    const bare = new RegExp(`(?<![A-Za-z0-9])${escape(id)}(?![0-9])(?!-(?:${others})(?![a-z0-9-]))`, 'g');
    const mine = [...moves.map((move) => move.from), ...todosOf(root, nd, folder)];
    const owned = (doc: Doc) => mine.some((path) => under(doc.path, path));
    replaceIn(docs, bare, to, owned);
    // What is the other feature's own — its folder, the test task named after it — names the other one for certain.
    const theirs = [...twins.map((twin) => `${ROOT_DIR_NAME}/knowledge/features/${twin}`), ...testTaskFolders(nd).filter((task) => twins.includes(task.id)).map((task) => task.path)];
    unsure = linesWith(docs, bare, (doc) => owned(doc) || theirs.some((path) => under(doc.path, path)), moves);
  }
  const outside = filesMentioning(root, id, ROOT_DIR_NAME);
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = {
    kind: 'feature',
    from: folder,
    to: next,
    moved: moves,
    rewritten,
    unsure,
    ...(outside.length > 0 ? { outside: outside.length > OUTSIDE_LISTED ? [...outside.slice(0, OUTSIDE_LISTED), `… and ${outside.length - OUTSIDE_LISTED} more`] : outside } : {}),
    next: [
      SYNC_NEXT,
      ...(unsure.length > 0 ? [`Read the lines under "unsure": each names ${id} where novadev could not tell which feature is meant (${twins.join(', ')} has that id too). Change the ones that mean ${next}.`] : []),
      ...(outside.length > 0 ? [`Files outside ${ROOT_DIR_NAME}/ name ${id} too (under "outside"): novadev did not touch them — read them.`] : []),
    ],
  };
  record(root, result, opts, {
    own: { path: `features/${next}/${FEATURE_DOC}`, note: `Renumbered: ${folder} is now ${next} (\`novadev renumber feature\`). ${id} was held twice.` },
    mention: `${folder} was renumbered to ${next}: what this page says about it names the new id.`,
  });
  return result;
}

// ---------------------------------------------------------------------------
// A batch
// ---------------------------------------------------------------------------

/** Rewrite what the registry of this clone says about the locks and the worktree HERE (another worktree's are its own). */
function moveRegistry(root: string, batch: string, change: { batch?: string; todo?: { from: string; to: string } }): void {
  const batchNow = change.batch ?? batch;
  for (const lock of registryLocks(root)) {
    if (lock.batch !== batch || !samePlace(lock.worktree, root)) continue;
    const rename = (todo: string | null) => (todo !== null && todo === change.todo?.from ? change.todo.to : todo);
    const covers = lock.covers === null ? null : lock.covers.map((todo) => rename(todo)!);
    if (change.batch === undefined && JSON.stringify(covers) === JSON.stringify(lock.covers) && rename(lock.todo) === lock.todo) continue;
    removeRegistryEntry(root, lock);
    writeRegistryLock(root, { ...lock, batch: batchNow, covers, todo: rename(lock.todo) });
  }
  const worktree = worktreeAt(root);
  if (worktree === null) return;
  const todos = worktree.todos.map((ref) => {
    const [refBatch, refTodo] = [ref.slice(0, ref.indexOf('/')), ref.slice(ref.indexOf('/') + 1)];
    if (refBatch !== batch) return ref;
    return `${batchNow}/${refTodo === change.todo?.from ? change.todo.to : refTodo}`;
  });
  if (JSON.stringify(todos) !== JSON.stringify(worktree.todos)) writeRegistryWorktree(root, { ...worktree, todos });
}

export function renumberBatch(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root)): Renumbered {
  const nd = novadevDir(root);
  const here = holdingsHere(nd);
  const batch = raw.replace(/\/+$/, '').split('/').pop() ?? '';
  if (!BATCH_RE.test(batch)) throw new Error(`"${raw}" is not a batch name (YYYY-MM-DD_N).`);
  if (!isDirectory(join(nd, 'todos', batch))) {
    throw new Error(here.batches.has(batch) ? `${batch} is archived: an archived batch keeps its name. Renumber the batch that is still in todos/.` : `No batch ${batch} in todos/.`);
  }
  const to = opts.to ?? freeBatchName(root, batch.slice(0, 10), places);
  if (!BATCH_RE.test(to)) throw new Error(`--to must be a batch name like ${batch.slice(0, 10)}_2 — not "${to}".`);
  if (to === batch) throw new Error(`The batch is already ${to}.`);
  if (here.batches.has(to)) throw new Error(`${to} is taken here (todos/ or the archive). Leave --to out, and novadev takes the next free name of that day.`);
  const elsewhere = places.find((place) => place.batches.has(to));
  if (elsewhere !== undefined) throw new Error(`${to} is taken ${elsewhere.where}. Leave --to out, and novadev takes the next free name of that day.`);

  const moves: Moved[] = [{ from: `${ROOT_DIR_NAME}/todos/${batch}`, to: `${ROOT_DIR_NAME}/todos/${to}` }];
  const docs = load(root);
  // A batch folder is one folder: its name means one batch in this checkout, wherever it is written.
  replaceIn(docs, new RegExp(`(?<![0-9A-Za-z_-])${escape(batch)}(?![0-9])`, 'g'), to);
  if (opts.dryRun !== true) moveRegistry(root, batch, { batch: to });
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = { kind: 'batch', from: batch, to, moved: moves, rewritten, unsure: [], next: [SYNC_NEXT] };
  record(root, result, opts, { mention: `Batch ${batch} was renamed to ${to} (\`novadev renumber batch\`): what this page cites of it names the new batch.` });
  return result;
}

// ---------------------------------------------------------------------------
// A todo
// ---------------------------------------------------------------------------

export function renumberTodo(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root)): Renumbered {
  const nd = novadevDir(root);
  const [batch = '', name = '', ...more] = raw.replace(/\/+$/, '').split('/');
  if (!BATCH_RE.test(batch) || name === '' || more.length > 0) throw new Error(`"${raw}" is not a todo: name it as <batch>/<folder>, like 2026-10-24_1/02-dark-mode.`);
  const batchDir = join(nd, 'todos', batch);
  if (!isDirectory(batchDir)) {
    throw new Error(holdingsHere(nd).batches.has(batch) ? `${batch} is archived: an archived todo keeps its number.` : `No batch ${batch} in todos/.`);
  }
  const folders = listDirs(batchDir);
  let folder = name;
  if (/^\d+$/.test(name)) {
    const holders = folders.filter((f) => todoNumber(f) !== null && Number(todoNumber(f)) === Number(name));
    if (holders.length > 1) throw new Error(`"${raw}" names ${holders.length} todos: ${holders.join(', ')}. Name the one to renumber by its folder.`);
    folder = holders[0] ?? name;
  }
  if (!folders.includes(folder)) throw new Error(`No todo "${name}" in todos/${batch}/.`);
  const number = todoNumber(folder);
  if (number === null) throw new Error(`${batch}/${folder} has no number to change: its folder does not start with one.`);
  const slug = folder.slice(number.length + 1);
  if (opts.to !== undefined && !/^\d+$/.test(opts.to)) throw new Error(`--to must be a number, like 04 — not "${opts.to}".`);
  const toNumber = opts.to !== undefined ? Number(opts.to) : freeTodoNumber(root, batch, places);
  const toText = String(toNumber).padStart(Math.max(2, number.length), '0');
  const next = `${toText}-${slug}`;
  if (toNumber === Number(number)) throw new Error(`${batch}/${folder} already has the number ${toText}.`);
  const sameNumber = (f: string) => todoNumber(f) !== null && Number(todoNumber(f)) === toNumber;
  const holder = folders.find((f) => f !== folder && sameNumber(f));
  if (holder !== undefined) throw new Error(`${batch}/${toText} is taken here: ${holder}. Leave --to out, and novadev takes the next free number.`);
  const elsewhere = places.find((place) => (place.batches.get(batch) ?? []).some((f) => f !== folder && f !== next && sameNumber(f)));
  if (elsewhere !== undefined) {
    throw new Error(`${batch}/${toText} is taken ${elsewhere.where}: ${(elsewhere.batches.get(batch) ?? []).find((f) => f !== folder && sameNumber(f))}. Leave --to out, and novadev takes the next free number.`);
  }
  // Who else carries the old number in this batch: with nobody, `<batch>/01` means this todo wherever it is written.
  const sharing = folders.filter((f) => f !== folder && todoNumber(f) !== null && Number(todoNumber(f)) === Number(number));

  const moves: Moved[] = [{ from: `${ROOT_DIR_NAME}/todos/${batch}/${folder}`, to: `${ROOT_DIR_NAME}/todos/${batch}/${next}` }];
  const docs = load(root);
  replaceIn(docs, new RegExp(`(?<![0-9A-Za-z_-])${escape(`${batch}/${folder}`)}(?![a-z0-9-])`, 'g'), `${batch}/${next}`);
  // Inside its own batch a todo is written by its folder alone (the lock, a waypoint, the batch's program).
  replaceIn(docs, new RegExp(`(?<![A-Za-z0-9_-])${escape(folder)}(?![a-z0-9-])`, 'g'), next, (doc) => under(doc.path, `${ROOT_DIR_NAME}/todos/${batch}`));
  const short = new RegExp(`(?<![0-9A-Za-z_-])${escape(`${batch}/${number}`)}(?![0-9A-Za-z-])`, 'g');
  let unsure: Unsure[] = [];
  if (sharing.length === 0) replaceIn(docs, short, `${batch}/${toText}`);
  else unsure = linesWith(docs, short, () => false, moves);
  if (opts.dryRun !== true) moveRegistry(root, batch, { todo: { from: folder, to: next } });
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = {
    kind: 'todo',
    from: `${batch}/${folder}`,
    to: `${batch}/${next}`,
    moved: moves,
    rewritten,
    unsure,
    next: [
      SYNC_NEXT,
      ...(unsure.length > 0 ? [`Read the lines under "unsure": each says "${batch}/${number}", which named ${sharing.length + 1} todos (${[folder, ...sharing].join(', ')}). Change the ones that mean ${next} to "${batch}/${toText}".`] : []),
    ],
  };
  record(root, result, opts, { mention: `Todo ${batch}/${folder} was renumbered to ${batch}/${next} (\`novadev renumber todo\`): what this page cites of it names the new number.` });
  return result;
}

// ---------------------------------------------------------------------------
// Every clash with the default branch
// ---------------------------------------------------------------------------

/**
 * Renumber every number of this branch that the default branch gave to something else — the PROBLEMS
 * `novadev sync` lists. A number a sibling worktree also took is not touched: either side may be the
 * one that changes, and that is not this command's to decide; those are answered under `left`.
 */
export function renumberClashes(root: string, opts: { dryRun?: boolean; by?: string } = {}): { renumbered: Renumbered[]; left: string[] } {
  const places = otherPlaces(root);
  const clashes = numberClashes(root, places);
  // The targets are given out here, one after the other: on a dry run nothing is taken, and two features
  // asked one by one would both be told the same free id.
  let featureNumber = Number(freeFeatureId(root, places).slice('FEAT-'.length));
  const batchNumber = new Map<string, number>();
  const todoNumberOf = new Map<string, number>();
  const renumbered: Renumbered[] = [];
  for (const clash of clashes.filter((c) => c.place.isDefault)) {
    if (clash.kind === 'feature') {
      renumbered.push(renumberFeature(root, clash.mine, { ...opts, to: `FEAT-${String(featureNumber++).padStart(4, '0')}` }, places));
    } else if (clash.kind === 'batch') {
      const day = clash.mine.slice(0, 10);
      const n = batchNumber.get(day) ?? Number(BATCH_RE.exec(freeBatchName(root, day, places))![4]);
      batchNumber.set(day, n + 1);
      renumbered.push(renumberBatch(root, clash.mine, { ...opts, to: `${day}_${n}` }, places));
    } else {
      const batch = clash.mine.slice(0, clash.mine.indexOf('/'));
      const n = todoNumberOf.get(batch) ?? freeTodoNumber(root, batch, places);
      todoNumberOf.set(batch, n + 1);
      renumbered.push(renumberTodo(root, clash.mine, { ...opts, to: String(n) }, places));
    }
  }
  const left = clashes.filter((c) => !c.place.isDefault).map((c) => `${c.kind} ${c.mine}: also ${c.theirs} ${c.place.where} — one of the two renumbers: \`novadev renumber ${c.kind} ${c.mine}\` here, or the same there`);
  return { renumbered, left };
}

// ---------------------------------------------------------------------------
// The command
// ---------------------------------------------------------------------------

function readOptions(args: readonly string[]): { positional: string[]; to?: string; by?: string; dryRun: boolean } {
  const out: { positional: string[]; to?: string; by?: string; dryRun: boolean } = { positional: [], dryRun: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg === '--to' || arg === '--by') {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} needs a value.\n${USAGE}`);
      if (arg === '--to') out.to = value;
      else out.by = value;
      i++;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option "${arg}".\n${USAGE}`);
    else out.positional.push(arg);
  }
  return out;
}

export function renumber(args: string[]): void {
  const [command, ...rest] = args;
  const root = requireProjectRoot();
  if (command !== 'feature' && command !== 'batch' && command !== 'todo' && command !== 'clashes') {
    console.error(USAGE);
    process.exit(2);
  }
  try {
    const { positional, to, by: rawBy, dryRun } = readOptions(rest);
    // Who renumbers, checked before anything moves: a name that is no actor must not leave a half-recorded change.
    const by = rawBy === undefined ? undefined : resolveActor(root, rawBy, { personOnly: false, what: 'renumbers' });
    const said = dryRun ? { dryRun: true, note: 'Nothing was changed: this is what would change.' } : {};
    if (command === 'clashes') {
      if (to !== undefined || positional.length > 0) throw new Error(`"clashes" takes no name and no --to: it renumbers every clash with the default branch.\n${USAGE}`);
      const { renumbered, left } = renumberClashes(root, { dryRun, ...(by !== undefined ? { by } : {}) });
      console.log(
        JSON.stringify(
          {
            ...said,
            renumbered,
            ...(left.length > 0 ? { left } : {}),
            ...(renumbered.length === 0 ? { nothing: 'No number of this branch is taken by something else on the default branch.' } : {}),
          },
          null,
          2,
        ),
      );
      return;
    }
    const target = positional[0];
    if (target === undefined || positional.length > 1) throw new Error(USAGE);
    const opts: RenumberOptions = { ...(to !== undefined ? { to } : {}), ...(by !== undefined ? { by } : {}), dryRun };
    const result = command === 'feature' ? renumberFeature(root, target, opts) : command === 'batch' ? renumberBatch(root, target, opts) : renumberTodo(root, target, opts);
    console.log(JSON.stringify({ ...said, renumbered: [result] }, null, 2));
  } catch (error) {
    console.log(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }, null, 2));
    process.exit(1);
  }
}
