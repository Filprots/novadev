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
//   - a line that is OLDER than the thing renumbered cannot mean it. When the feature, the batch or the todo was
//     made on this branch (it is not there where the branch left the default branch), a line that already
//     held the number there is left as it is and listed under `unsure`: an example in a page, an id of
//     something else — with one owner of the number here and with two, for the bare number and for the whole
//     folder name. On the default branch itself there is no such test. `read` lists the lines of knowledge
//     pages that WERE changed, for somebody to read: every changed page is named;
//   - WHERE A NUMBER HAS TWO OWNERS IN THIS CHECKOUT (the clash was merged already) a bare `FEAT-0001` or
//     `<batch>/01` cannot be told apart by its text. Then only what certainly belongs to the renumbered one
//     is rewritten — its own folders, and for a feature the todos that name its test task or that its
//     feature.md names — and every other line that holds the bare number is listed under `unsure`, untouched.
//     So renumber on the branch, BEFORE the merge, where the number still means one thing;
//   - the locks this worktree holds on the batch or the todo follow it (working.md moves with the folder; the
//     registry entry is rewritten). A lock in another worktree is that worktree's: it is left as it is — and
//     so a todo that is IN WORK is renumbered only where its lock is, and only while no other checkout shows
//     it under the same name: otherwise it would be in work under one name and free under the other, and the
//     command refuses (`renumber clashes` says such a refusal under `left` and goes on with the others). A
//     batch is asked the same for every todo of it, and for its own lock;
//   - a renumbered feature is a concept that changed: with `--by <actor>` the command records an "update"
//     for it in the knowledge log; without it `novadev sync` asks for that entry. A page that only MENTIONS
//     the number is rewritten and gets no new stamp: nobody re-read it, so who wrote it and when it is due
//     for a re-check stay as they were (the knowledge audit knows what was renumbered: numbers.ts);
//   - a batch that another place of the clone shares — the default branch, a sibling — is one batch: it is
//     not renamed here (that would split it); the todo that clashes is renumbered instead. A todo another
//     place has under the same name is one todo in the same way: on a task branch it is not renumbered.
//     The exception to both: the number or the name really IS held twice, the default branch does not
//     have this one, and only branches nobody has checked out carry it too — then somebody must begin, and
//     `next` says who else still has the old one. Another WORKTREE that shows it is no exception (the
//     owner's decision, 2026-12-02): work could start there under the old name. On the default branch a
//     shared todo is renumbered: that is the cure for two that were merged with one number;
//   - a batch or a todo that was in todos/ where this branch left the default branch, and that the default
//     branch has renumbered, renamed or archived since, is not this branch's: the merge moves it, and
//     renumbered here it would get a third name. On a task branch it is refused;
//   - a batch in todos/ whose name this checkout's ARCHIVE also has is two batches of one name: the one in
//     todos/ is renamed with what certainly is its own, and not one byte of the archived one changes — a
//     ref to a todo folder name both have is followed only inside the batch in todos/, and listed elsewhere;
//   - `--dry-run` changes nothing and answers what would change.
//
// It answers JSON on stdout, and errors as `{ "error": … }` with a non-zero exit. Derived files (work.md,
// tests.md, the indexes, completed.md) are rewritten like any text and then made right by `novadev sync`:
// `next` in the answer says so.
import { existsSync, lstatSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectDefaultBranch } from './branch.ts';
import { filesAtCommits, filesMentioning, headSummary } from './git.ts';
import { parseEvents, recordEvents } from './knowledge-log.ts';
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
import {
  type Place,
  batchToken,
  featureIdOf,
  featureToken,
  freeBatchName,
  freeFeatureId,
  freeTodoNumber,
  holdingsHere,
  movedOnDefault,
  numberClashes,
  otherPlaces,
  partedAt,
  todoNumber,
  todoRefToken,
  todoShortToken,
} from './numbers.ts';
import { registryDir, registryLocks, removeRegistryEntry, samePlace, worktreeAt, writeRegistryLock, writeRegistryWorktree } from './registry.ts';
import { resolveActor } from './todo-meta.ts';
import { lockHolding } from './work.ts';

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
/** How many changed lines of knowledge pages are named under `read` — spent page by page: every changed page is named. */
const READ_LISTED = 40;
const SYNC_NEXT = 'Run `novadev sync`: it rewrites the derived files (work.md, tests.md, the indexes, completed.md).';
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
  /** The lines of wiki pages, memories and other features' pages that were changed: a page may have meant something else. */
  read?: Unsure[];
  /** Tracked files outside `.novadev/` that name the old feature id (a feature only). */
  outside?: string[];
  /** The renumbered feature, when the command recorded its change in the knowledge log (a feature, with `--by`). */
  recorded?: string[];
  /** What is left for whoever ran it, in order. */
  next: string[];
};

/** A renumbering that is not this checkout's to do now (a todo in work elsewhere). `renumber clashes` says it and goes on. */
export class Refused extends Error {}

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

/** The lines of a file that are left as they are, by index: a replacement never adds or removes a line. */
type Kept = ReadonlyMap<string, ReadonlySet<number>>;

/**
 * Replace every match of `token` in the docs `only` allows (all of them when it is left out) — but never
 * on a line `kept` names.
 */
function replaceIn(docs: readonly Doc[], token: RegExp, to: string, only?: (doc: Doc) => boolean, kept?: Kept): void {
  for (const doc of docs) {
    if (only !== undefined && !only(doc)) continue;
    const count = () => {
      doc.mentions += 1;
      return to;
    };
    const lines = kept?.get(doc.path);
    doc.next =
      lines === undefined
        ? doc.next.replace(token, count)
        : doc.next
            .split('\n')
            .map((line, index) => (lines.has(index) ? line : line.replace(token, count)))
            .join('\n');
  }
}

/**
 * The lines that already held `token` in `commit` — where this branch left the default branch. Asked only
 * for a number this branch MADE: such a line is older than the thing renumbered, so it cannot mean it.
 */
function olderLines(root: string, docs: readonly Doc[], token: RegExp, commit: string): { kept: Kept; unsure: Unsure[] } {
  const one = new RegExp(token.source, token.flags.replace('g', ''));
  const holding = docs.filter((doc) => one.test(doc.text));
  const then = filesAtCommits(root, holding.map((doc) => ({ commit, path: doc.path }))) ?? [];
  const kept = new Map<string, Set<number>>();
  const unsure: Unsure[] = [];
  holding.forEach((doc, at) => {
    const before = then[at];
    if (typeof before !== 'string') return;
    const old = new Set(before.split('\n').filter((line) => one.test(line)));
    doc.text.split('\n').forEach((line, index) => {
      if (!old.has(line)) return;
      kept.set(doc.path, (kept.get(doc.path) ?? new Set<number>()).add(index));
      if (!DERIVED_KNOWLEDGE.test(doc.path)) unsure.push({ path: doc.path, line: index + 1, text: line.trim().slice(0, 200) });
    });
  });
  return { kept, unsure };
}

/**
 * The lines of authored knowledge pages that the rewrite changed, outside `own` — for somebody to read.
 * Every changed page is named: its first changed line always, then one more of each page in turn while
 * the limit lasts, and a last entry (line 0) that says how many more of its lines changed.
 */
function changedKnowledge(docs: readonly Doc[], own: readonly string[], moves: readonly Moved[]): Unsure[] {
  const pages: { path: string; lines: Unsure[] }[] = [];
  for (const doc of docs) {
    if (doc.next === doc.text || !under(doc.path, `${ROOT_DIR_NAME}/knowledge`) || DERIVED_KNOWLEDGE.test(doc.path) || doc.path === `${ROOT_DIR_NAME}/knowledge/log.md`) continue;
    if (own.some((path) => under(doc.path, path))) continue;
    const before = doc.text.split('\n');
    const path = after(doc.path, moves);
    const lines: Unsure[] = [];
    doc.next.split('\n').forEach((line, index) => {
      if (line !== before[index]) lines.push({ path, line: index + 1, text: line.trim().slice(0, 200) });
    });
    if (lines.length > 0) pages.push({ path, lines });
  }
  const take = pages.map(() => 1);
  let left = READ_LISTED - pages.length;
  for (let round = 1; left > 0; round++) {
    let gave = false;
    for (let at = 0; at < pages.length && left > 0; at++) {
      if (take[at] !== round || pages[at]!.lines.length <= round) continue;
      take[at] = round + 1;
      left--;
      gave = true;
    }
    if (!gave) break;
  }
  return pages.flatMap((page, at) => {
    const more = page.lines.length - take[at]!;
    return [...page.lines.slice(0, take[at]), ...(more > 0 ? [{ path: page.path, line: 0, text: `… and ${more} more changed line(s) in this page` }] : [])];
  });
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

/** Is this checkout on the project's default branch? Only there is a thing other places also carry renumbered for all of them. */
function onDefaultBranch(root: string): boolean {
  const name = projectDefaultBranch(root);
  return name !== null && headSummary(root)?.branch === name;
}

/** `on branch x`, or `on branch x and in 2 more place(s)`: who else carries a thing under its old name. */
const whoElse = (others: readonly Place[]): string => `${others[0]!.where}${others.length > 1 ? ` and in ${others.length - 1} more place(s)` : ''}`;

/**
 * The other worktrees that show a batch or a todo under the same name (owner's decision, 2026-12-02): on a
 * task branch it is renumbered in one checkout only, so work cannot start on both names.
 */
function carriedByWorktrees(what: string, carriers: readonly Place[], holder: string | null): string {
  const first = carriers[0]!;
  const branch = first.branch === null ? '' : ` (\`git merge ${first.branch}\`)`;
  return (
    `${what} is also ${whoElse(carriers)} under the same name${holder === null ? '' : `, in work there (${holder})`}: renumbered in one worktree, it would have two names until the two are merged, and work could start on each. ` +
    `Renumber it in one worktree only, once no other shows it: bring what that one holds into this branch if it is wanted${branch}, remove that worktree (\`novadev worktree remove <name>\`, or \`git worktree remove <path>\`), then renumber it here.`
  );
}

/**
 * Why a lock stops the renumbering of these todos of `batch` here — or null. A todo in work has ONE lock, on
 * one name: renumbered where its lock is not, or while another checkout still shows it under the old name,
 * it would be in work under one name and free under the other. Asked for a todo and, for every todo of it,
 * for a batch.
 */
function lockRefusal(root: string, nd: string, batch: string, folders: readonly string[], carriers: readonly Place[], what: string): string | null {
  const locks = registryLocks(root).filter((lock) => lock.batch === batch && (lock.covers === null || folders.some((folder) => lock.covers!.includes(folder))));
  const elsewhere = locks.find((lock) => !samePlace(lock.worktree, root));
  if (elsewhere !== undefined) {
    const which = elsewhere.todo ?? elsewhere.covers?.find((folder) => folders.includes(folder)) ?? null;
    return (
      `${which === null ? `${batch} (the whole batch)` : `${batch}/${which}`} is in work in ${elsewhere.worktree} (${elsewhere.agent}): its lock would go on guarding the old ${what === 'todo' ? 'number' : 'name'} only. ` +
      `Renumber ${what === 'todo' ? 'it' : 'the batch'} once that work has stopped (\`novadev work stop\` there).`
    );
  }
  const here = locks.filter((lock) => samePlace(lock.worktree, root));
  // The lock is first of all a FILE (working.md); the registry is its mirror for the other worktrees. A lock
  // file here that the registry does not know for this worktree came with a merge, or from another clone
  // (a paused lock travels): nobody of this clone answers for it, and every checkout that has the file reads
  // the todo as in work under its old name. Outside git there is no registry: a lock file is the holder's own.
  if (registryDir(root) !== null) {
    for (const folder of folders) {
      const fileLock = lockHolding(nd, batch, folder);
      if (fileLock === null || here.some((lock) => lock.covers === null || lock.covers.includes(folder))) continue;
      const whose = fileLock.state === 'ok' ? `${fileLock.lock.state} by ${fileLock.lock.agent}` : 'a lock that cannot be read';
      const ref = fileLock.todo === null ? batch : `${batch}/${folder}`;
      // Resumed here, it would only be refused by the next check while another worktree shows it: then the end is the one way on.
      const ways =
        carriers.length > 0
          ? `End it (\`novadev work stop ${ref} --take\`), then renumber: resumed here, it would still be refused while ${whoElse(carriers)} shows ${what === 'todo' ? 'the todo' : 'the batch'} under this name.`
          : `Resume it here (\`novadev work start ${ref} --take\`) or end it (\`novadev work stop ${ref} --take\`), then renumber.`;
      return `${batch}/${folder} has a lock in this checkout (${whose}) that no worktree of this clone answers for: it came with a merge, or from another clone. Every checkout that has that file reads the todo as in work under its old name. ${ways}`;
    }
  }
  if (here.length > 0 && carriers.length > 0) {
    const which = here[0]!.todo ?? here[0]!.covers?.find((folder) => folders.includes(folder)) ?? null;
    return (
      `${which === null ? batch : `${batch}/${which}`} is in work here, and ${what === 'todo' ? 'it' : 'the batch'} is also ${whoElse(carriers)} under the same name: renumbered now, it would read "open" there, with no holder, until that is merged with this. ` +
      `Stop the work (\`novadev work stop\`), then renumber ${what === 'todo' ? 'it' : 'the batch'}.`
    );
  }
  return null;
}

/** What the answer says about `read`. */
const readNote = (from: string, to: string, such: string): string =>
  `Read the lines under "read": knowledge pages that named ${from} and now name ${to}. A page may have meant something else by it (${such}): put that line back.`;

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
 * Record a feature's renumbering in the knowledge log — an "update" on the feature itself — or, without
 * `by`, say that the entry is owed. Pages that only mention the number get no entry and no new stamp.
 */
function record(root: string, result: Renumbered, opts: RenumberOptions, own: { path: string; note: string }): void {
  if (opts.by === undefined) {
    result.next.unshift(`Record the renumbering: \`novadev knowledge log\` with { "path": "${own.path}", "event": "update", "note": "…why…" } — or pass \`--by <actor>\` and this command records it. A page that only mentions the number needs no entry.`);
    return;
  }
  if (opts.dryRun === true) return;
  const nd = novadevDir(root);
  recordEvents(root, nd, parseEvents(root, nd, { events: [{ path: own.path, event: 'update', by: opts.by, note: own.note }] }));
  result.recorded = [own.path];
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
 * The todo folders that certainly belong to the feature in `folder`: the ones its test task's plan lists,
 * and the ones whose gate or confirmation names that task. Asked only when another feature here carries
 * the same id, and a `**Feature:** FEAT-0001` line alone says nothing. A todo its feature.md merely NAMES
 * is not one of them: a page also names what it must not be confused with.
 */
function todosOf(root: string, nd: string, folder: string): string[] {
  const all = listAllTodos(nd);
  const named = new Set<string>();
  const add = (ref: string) => {
    const hit = all.find((todo) => todo.ref === ref) ?? onlyOne(all.filter((todo) => `${todo.batch}/${todoNumber(todo.todo) ?? ''}` === ref));
    if (hit !== null && hit !== undefined) named.add(hit.dir.slice(root.length + 1));
  };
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

export function renumberFeature(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root), carried?: Doc[]): Renumbered {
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

  const docs = carried ?? load(root);
  let unsure: Unsure[] = [];
  const older = 'A line that is older than the thing renumbered was left as it is: it cannot mean it.';
  let olderNote: string | null = null;
  // Where this branch left the default branch, when this branch made the feature: a line from before cannot mean it.
  const from = partedAt(root, places);
  const madeHere = from !== null && !from.holdings.features.includes(folder);
  let oldAmongUnsure = 0;
  if (alone) {
    // `FEAT-0001` and everything that starts with it — the folder, the task — in one pass. A feature this
    // branch made is not meant by a line that was there before the branch.
    const before = madeHere ? olderLines(root, docs, featureToken(id), from.commit) : null;
    replaceIn(docs, featureToken(id), to, undefined, before?.kept);
    unsure = before?.unsure ?? [];
    if (unsure.length > 0) olderNote = `Read the lines under "unsure": each names ${id} in a line that was there before this branch made ${folder}. ${older} Change one only when you know it should follow.`;
  } else {
    // The whole folder name names this feature and no other — but not in a line that is older than the feature.
    const whole = new RegExp(`(?<![A-Za-z0-9])${escape(folder)}(?![a-z0-9-])`, 'g');
    replaceIn(docs, whole, next, undefined, madeHere ? olderLines(root, docs, whole, from.commit).kept : undefined);
    // The bare id, but never as the start of the other feature's folder name: that one names the other.
    const others = twins.map((twin) => escape(twin.slice(id.length + 1))).join('|');
    const bare = new RegExp(`(?<![A-Za-z0-9])${escape(id)}(?![0-9])(?!-(?:${others})(?![a-z0-9-]))`, 'g');
    const mine = [...moves.map((move) => move.from), ...todosOf(root, nd, folder)];
    const owned = (doc: Doc) => mine.some((path) => under(doc.path, path));
    replaceIn(docs, bare, to, owned);
    // What is the other feature's own — its folder, the test task named after it — names the other one for certain.
    const theirs = [...twins.map((twin) => `${ROOT_DIR_NAME}/knowledge/features/${twin}`), ...testTaskFolders(nd).filter((task) => twins.includes(task.id)).map((task) => task.path)];
    unsure = linesWith(docs, bare, (doc) => owned(doc) || theirs.some((path) => under(doc.path, path)), moves);
    // Of those, the lines from before this branch cannot mean the feature it made: they go last, and are counted.
    if (madeHere) {
      const old = new Set(olderLines(root, docs, featureToken(id), from.commit).unsure.map((line) => `${after(line.path, moves)}:${line.line}`));
      const isOld = (line: Unsure) => old.has(`${line.path}:${line.line}`);
      oldAmongUnsure = unsure.filter(isOld).length;
      unsure = [...unsure.filter((line) => !isOld(line)), ...unsure.filter(isOld)];
    }
  }
  const outside = filesMentioning(root, id, ROOT_DIR_NAME);
  const read = changedKnowledge(docs, moves.map((move) => move.from), moves);
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = {
    kind: 'feature',
    from: folder,
    to: next,
    moved: moves,
    rewritten,
    unsure,
    ...(read.length > 0 ? { read } : {}),
    ...(outside.length > 0 ? { outside: outside.length > OUTSIDE_LISTED ? [...outside.slice(0, OUTSIDE_LISTED), `… and ${outside.length - OUTSIDE_LISTED} more`] : outside } : {}),
    next: [
      SYNC_NEXT,
      ...(olderNote !== null ? [olderNote] : []),
      ...(unsure.length > 0 && olderNote === null
        ? [
            `Read the lines under "unsure": each names ${id} where novadev could not tell which feature is meant (${twins.join(', ')} has that id too). Change the ones that mean ${next}.` +
              (oldAmongUnsure > 0 ? ` ${oldAmongUnsure === unsure.length ? `All ${oldAmongUnsure}` : `The last ${oldAmongUnsure}`} of them were there before this branch made ${folder}: they cannot mean it.` : ''),
          ]
        : []),
      ...(read.length > 0 ? [readNote(id, to, 'an old id, an example')] : []),
      ...(outside.length > 0 ? [`Files outside ${ROOT_DIR_NAME}/ name ${id} too (under "outside"): novadev did not touch them — read them.`] : []),
    ],
  };
  record(root, result, opts, { path: `features/${next}/${FEATURE_DOC}`, note: `Renumbered: ${folder} is now ${next} (\`novadev renumber feature\`).` });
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

export function renumberBatch(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root), carried?: Doc[]): Renumbered {
  const nd = novadevDir(root);
  const here = holdingsHere(nd);
  const batch = raw.replace(/\/+$/, '').split('/').pop() ?? '';
  if (!BATCH_RE.test(batch)) throw new Error(`"${raw}" is not a batch name (YYYY-MM-DD_N).`);
  if (!isDirectory(join(nd, 'todos', batch))) {
    throw new Error(here.batches.has(batch) ? `${batch} is archived: an archived batch keeps its name. Renumber the batch that is still in todos/.` : `No batch ${batch} in todos/.`);
  }
  const mine = here.open.get(batch) ?? [];
  const base = places.find((place) => place.isDefault);
  const theirs = base?.batches.get(batch) ?? [];
  // This checkout's own archive has a batch of this name: one name, two batches, here. That is what this cures.
  const twoHere = here.archived.has(batch);
  const onDefaultHere = onDefaultBranch(root);
  const parted = onDefaultHere ? null : partedAt(root, places);
  // A todo of this batch that is the default branch's too: it was in todos/ where this branch left the default
  // branch. A folder name alone says nothing — a second clone may have filed a todo of the same name. Only when
  // git cannot tell, the default branch's folder names are asked.
  const fromBase = (folder: string): boolean => (parted === null ? theirs.includes(folder) : (parted.holdings.open.get(batch) ?? []).includes(folder));
  // The default branch archived, renamed or removed the batch since this branch left it, and this checkout still
  // carries what was there: the merge of the default branch moves that here too. Renamed before that, it would
  // be moved twice, or get a third name.
  if (!onDefaultHere && base !== undefined) {
    const moved = movedOnDefault(root, places).batches.has(batch) || (parted === null && !twoHere && base.archived.has(batch) && mine.some((folder) => theirs.includes(folder)));
    if (moved) {
      const added = mine.filter((folder) => !fromBase(folder));
      const archivedThere = base.archived.has(batch) && mine.some((folder) => fromBase(folder) && theirs.includes(folder));
      throw new Refused(
        `${batch} was in todos/ where this branch left the default branch, and ${base.where} it has been ${archivedThere ? 'archived' : 'renamed or removed'} since; this checkout still has its todos in todos/ (${mine.filter(fromBase).slice(0, 3).join(', ')}). ` +
          `Merge the default branch in first (\`novadev worktree sync\`, or \`git merge ${base.branch}\` and \`novadev sync --after-merge\`): it moves them here too. ` +
          (added.length > 0 ? `Then renumber the batch: it will hold only what this branch added (${added.slice(0, 3).join(', ')}).` : 'Nothing of it was added on this branch: after that merge there is nothing to renumber.'),
      );
    }
  }
  // One batch in two places is not this checkout's to rename: the others would keep the old name, and the batch
  // would be two. With the default branch that is never wanted — what clashes there is a todo's number. With
  // another worktree it is refused too (on a task branch). With a branch nobody has checked out it is refused
  // unless the NAME is held twice: then one of them must begin, and the answer says who else still has the old name.
  const shares = (place: Place) => (place.batches.get(batch) ?? []).some((folder) => mine.includes(folder) && (!place.isDefault || fromBase(folder)));
  const sharedText = (place: Place) =>
    `${batch} is also ${place.where}, with the same todos (${(place.batches.get(batch) ?? []).filter((folder) => mine.includes(folder)).slice(0, 3).join(', ')}): it is one batch, and renaming it here would split it. Renumber the todo that clashes instead: \`novadev renumber todo ${batch}/<folder>\`.`;
  if (!twoHere && base !== undefined && shares(base)) throw new Refused(sharedText(base));
  const others = places.filter((place) => !place.isDefault && shares(place));
  const carriers = others.filter((place) => place.checkout);
  if (!onDefaultHere && carriers.length > 0) {
    const lock = registryLocks(root).find((l) => l.batch === batch && !samePlace(l.worktree, root));
    throw new Refused(carriedByWorktrees(batch, carriers, lock === undefined ? null : lock.agent));
  }
  // A todo of the batch in work: its lock is on the old name (the batch's own lock too).
  const locked = lockRefusal(root, nd, batch, mine, carriers, 'batch');
  if (locked !== null) throw new Refused(locked);
  const heldTwice = twoHere || base?.archived.has(batch) === true || numberClashes(root, places).some((clash) => clash.kind === 'batch' && clash.mine === batch);
  if (others.length > 0 && !heldTwice) throw new Refused(sharedText(others[0]!));
  const to = opts.to ?? freeBatchName(root, batch.slice(0, 10), places);
  if (!BATCH_RE.test(to)) throw new Error(`--to must be a batch name like ${batch.slice(0, 10)}_2 — not "${to}".`);
  if (to === batch) throw new Error(`The batch is already ${to}.`);
  if (here.batches.has(to)) throw new Error(`${to} is taken here (todos/ or the archive). Leave --to out, and novadev takes the next free name of that day.`);
  const elsewhere = places.find((place) => place.batches.has(to));
  if (elsewhere !== undefined) throw new Error(`${to} is taken ${elsewhere.where}. Leave --to out, and novadev takes the next free name of that day.`);

  const moves: Moved[] = [{ from: `${ROOT_DIR_NAME}/todos/${batch}`, to: `${ROOT_DIR_NAME}/todos/${to}` }];
  const docs = carried ?? load(root);
  let unsure: Unsure[] = [];
  let unsureNote: string | null = null;
  if (twoHere) {
    // Two batches of one name in this checkout: the one in todos/ and the one in the archive. Only what
    // certainly means the one in todos/ follows — its own files, and the refs to its todos; a bare name
    // that could mean either is listed, untouched.
    const own = `${ROOT_DIR_NAME}/todos/${batch}`;
    const archivedDirs = listDirs(join(nd, 'archive')).flatMap((year) => [join(nd, 'archive', year, 'todos', batch), join(nd, 'archive', year, batch)]).filter(isDirectory);
    const archivedTodos = archivedDirs.flatMap((dir) => listDirs(dir));
    const numbersThere = new Set(archivedTodos.map((folder) => todoNumber(folder)).filter((n): n is string => n !== null).map(Number));
    const numbersHere = new Set(mine.map((folder) => todoNumber(folder)).filter((n): n is string => n !== null).map(Number));
    // A ref to one of the ARCHIVED batch's todos — its folder, or a number only it has — names that one for certain.
    const theirRefs = [...archivedTodos.map(escape), ...[...numbersThere].filter((n) => !numbersHere.has(n)).map((n) => `0*${n}`)];
    const bare = new RegExp(`(?<![0-9A-Za-z_-])${escape(batch)}(?![0-9])${theirRefs.length > 0 ? `(?!/(?:${theirRefs.join('|')})(?![a-z0-9-]))` : ''}`, 'g');
    // Inside its own folder the name is this batch's — but for such a ref.
    replaceIn(docs, bare, to, (doc) => under(doc.path, own));
    // The archived batch is history: not one byte of its files changes.
    const archivedPaths = archivedDirs.map((dir) => dir.slice(root.length + 1));
    const outsideTheArchived = (doc: Doc) => !archivedPaths.some((path) => under(doc.path, path));
    // A todo folder BOTH batches have: its full ref names either — but inside this batch's own files.
    const inBoth = mine.filter((folder) => archivedTodos.includes(folder));
    for (const folder of mine) {
      replaceIn(docs, todoRefToken(batch, folder), `${to}/${folder}`, inBoth.includes(folder) ? (doc) => under(doc.path, own) : outsideTheArchived);
      const number = todoNumber(folder);
      // The short ref of a number only this batch has can mean nothing else.
      if (number !== null && !numbersThere.has(Number(number))) replaceIn(docs, todoShortToken(batch, number), `${to}/${number}`, outsideTheArchived);
    }
    // What still names the batch, or a todo both have, outside both batches' own files: it could mean either.
    const skip = (doc: Doc) => under(doc.path, own) || !outsideTheArchived(doc);
    const seen = new Set<string>();
    unsure = [...linesWith(docs, bare, skip, moves), ...inBoth.flatMap((folder) => linesWith(docs, todoRefToken(batch, folder), skip, moves))]
      .filter((line) => !seen.has(`${line.path}:${line.line}`) && seen.add(`${line.path}:${line.line}`) !== undefined)
      .sort((a, b) => (a.path === b.path ? a.line - b.line : a.path < b.path ? -1 : 1));
    if (unsure.length > 0) unsureNote = `Read the lines under "unsure": each names ${batch} where novadev could not tell which batch is meant (the archive has a batch of this name too). Change the ones that mean ${to}.`;
  } else {
    // A batch folder is one folder: its name means one batch in this checkout, wherever it is written.
    // … unless the line is older than the batch: a batch this branch made is not meant by a line from before the branch.
    const from = partedAt(root, places);
    const before = from !== null && !from.holdings.batches.has(batch) ? olderLines(root, docs, batchToken(batch), from.commit) : null;
    replaceIn(docs, batchToken(batch), to, undefined, before?.kept);
    unsure = before?.unsure ?? [];
    if (unsure.length > 0) unsureNote = `Read the lines under "unsure": each names ${batch} in a line that was there before this branch made the batch. It was left as it is: it cannot mean it. Change one only when you know it should follow.`;
  }
  const read = changedKnowledge(docs, [], moves);
  if (opts.dryRun !== true) moveRegistry(root, batch, { batch: to });
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = {
    kind: 'batch',
    from: batch,
    to,
    moved: moves,
    rewritten,
    unsure,
    ...(read.length > 0 ? { read } : {}),
    next: [
      SYNC_NEXT,
      ...(others.length > 0 ? [`${batch} is also ${whoElse(others)} under its old name, until that is merged with this: bring this renumbering there soon, and do not rename it there too.`] : []),
      ...(unsureNote !== null ? [unsureNote] : []),
      ...(read.length > 0 ? [readNote(batch, to, 'a batch of another project, an example')] : []),
    ],
  };
  return result;
}

// ---------------------------------------------------------------------------
// A todo
// ---------------------------------------------------------------------------

export function renumberTodo(root: string, raw: string, opts: RenumberOptions = {}, places: readonly Place[] = otherPlaces(root), carried?: Doc[]): Renumbered {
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
  // Who else has this very todo, under the same name.
  const alsoAt = places.filter((place) => (place.batches.get(batch) ?? []).includes(folder));
  const onDefault = alsoAt.find((place) => place.isDefault);
  const others = alsoAt.filter((place) => !place.isDefault && !(onDefault !== undefined && place.branch === onDefault.branch));
  // The other worktrees that show this todo under the same name.
  const carriers = others.filter((place) => place.checkout);
  const onDefaultHere = onDefaultBranch(root);
  if (!onDefaultHere) {
    // The default branch renumbered, renamed or archived it since this branch left it: the merge moves it here too.
    const base = places.find((place) => place.isDefault);
    if (base !== undefined && movedOnDefault(root, places).todos.has(`${batch}/${folder}`)) {
      throw new Refused(
        `${batch}/${folder} was there under this name where this branch left the default branch, and ${base.where} it has been renumbered, renamed, archived or removed since: it is not this branch's to renumber, and renumbered here it would get a third name. ` +
          `Merge the default branch in (\`novadev worktree sync\`, or \`git merge ${base.branch}\` and \`novadev sync --after-merge\`): git moves it here too.`,
      );
    }
    // A todo other places have under the same name is ONE todo. Renumbered in one of them it has two names until
    // they are merged, and work can start on each.
    if (onDefault !== undefined) {
      throw new Refused(
        `${batch}/${folder} is also ${onDefault.where} under the same name: it is one todo. Renumbered here it would have two names until the merge, and work could start on each. ` +
          'A todo both hold clashes with nothing. If another todo of this branch took its number, renumber that one; two todos that are both on the default branch are renumbered there.',
      );
    }
    if (carriers.length > 0) {
      const lock = registryLocks(root).find((l) => l.batch === batch && (l.covers === null || l.covers.includes(folder)) && !samePlace(l.worktree, root));
      throw new Refused(carriedByWorktrees(`${batch}/${folder}`, carriers, lock === undefined ? null : lock.agent));
    }
  }
  const locked = lockRefusal(root, nd, batch, [folder], carriers, 'todo');
  if (locked !== null) throw new Refused(locked);
  // On the default branch a todo other places carry is renumbered: that is how two todos that were merged with
  // one number are cured — the others get it with their next merge. On a task branch only a branch nobody has
  // checked out can still carry it here, and only when its number really is held twice is it renumbered: then
  // somebody must begin, and the answer says who else still has the old name.
  if (!onDefaultHere) {
    const heldTwice = sharing.length > 0 || numberClashes(root, places).some((clash) => clash.kind === 'todo' && clash.mine === `${batch}/${folder}`);
    if (others.length > 0 && !heldTwice) {
      throw new Refused(
        `${batch}/${folder} is also ${whoElse(others)} under the same name, and nothing holds its number twice: it needs no new number. ` +
          'Renumbered here it would have two names until the two are merged, and work could start on each.',
      );
    }
  }

  const moves: Moved[] = [{ from: `${ROOT_DIR_NAME}/todos/${batch}/${folder}`, to: `${ROOT_DIR_NAME}/todos/${batch}/${next}` }];
  const docs = carried ?? load(root);
  // Where this branch left the default branch, when this branch made the todo: a line from before cannot mean it.
  const from = partedAt(root, places);
  const madeHere = from !== null && !(from.holdings.batches.get(batch) ?? []).includes(folder);
  // The full ref names this todo and no other — but not in a line that is older than the todo.
  const full = todoRefToken(batch, folder);
  const beforeFull = madeHere ? olderLines(root, docs, full, from.commit) : null;
  replaceIn(docs, full, `${batch}/${next}`, undefined, beforeFull?.kept);
  // Inside its own batch a todo is written by its folder alone (the lock, a waypoint, the batch's program).
  replaceIn(docs, new RegExp(`(?<![A-Za-z0-9_-])${escape(folder)}(?![a-z0-9-])`, 'g'), next, (doc) => under(doc.path, `${ROOT_DIR_NAME}/todos/${batch}`));
  const short = todoShortToken(batch, number);
  let unsure: Unsure[] = [];
  let olderNote: string | null = null;
  if (sharing.length === 0) {
    // A todo this branch made is not meant by a "<batch>/NN" that was written before the branch.
    const before = madeHere ? olderLines(root, docs, short, from.commit) : null;
    replaceIn(docs, short, `${batch}/${toText}`, undefined, before?.kept);
    unsure = before?.unsure ?? [];
  } else unsure = linesWith(docs, short, () => false, moves);
  const wholeLeft = (beforeFull?.unsure ?? []).filter((line) => !unsure.some((other) => other.path === line.path && other.line === line.line));
  if (sharing.length === 0 && unsure.length + wholeLeft.length > 0) {
    olderNote = `Read the lines under "unsure": each says "${batch}/${number}" in a line that was there before this branch made ${folder}. It was left as it is: it cannot mean it. Change one only when you know it should follow.`;
  }
  const shared = unsure.length;
  unsure = [...unsure, ...wholeLeft];
  const read = changedKnowledge(docs, [], moves);
  if (opts.dryRun !== true) moveRegistry(root, batch, { todo: { from: folder, to: next } });
  const rewritten = finish(root, docs, moves, opts.dryRun === true);
  const result: Renumbered = {
    kind: 'todo',
    from: `${batch}/${folder}`,
    to: `${batch}/${next}`,
    moved: moves,
    rewritten,
    unsure,
    ...(read.length > 0 ? { read } : {}),
    next: [
      SYNC_NEXT,
      ...(others.length > 0
        ? [`${batch}/${folder} is also ${whoElse(others)} under its old number, until that is merged with this: work that starts there on the old name is not guarded. Bring this renumbering there soon.`]
        : []),
      ...(olderNote !== null ? [olderNote] : []),
      ...(unsure.length > 0 && olderNote === null
        ? [
            (shared > 0 ? `Read the lines under "unsure": each says "${batch}/${number}", which named ${sharing.length + 1} todos (${[folder, ...sharing].join(', ')}). Change the ones that mean ${next} to "${batch}/${toText}".` : 'Read the lines under "unsure".') +
              (wholeLeft.length > 0 ? ` The last ${wholeLeft.length} name ${batch}/${folder} whole, in a line that was there before this branch made it: they were left as they are.` : ''),
          ]
        : []),
      ...(read.length > 0 ? [readNote(`${batch}/${number}`, `${batch}/${toText}`, 'another todo, an example')] : []),
    ],
  };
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
export function renumberClashes(root: string, opts: { dryRun?: boolean; by?: string } = {}): { renumbered: Renumbered[]; left: string[]; refused: string[] } {
  const places = otherPlaces(root);
  const clashes = numberClashes(root, places);
  // On a dry run nothing is written, so a later renumbering would read the tree as it was before the earlier
  // ones. One text of the tree is carried through them instead: each quotes its lines as the real run will.
  const carried = opts.dryRun === true ? load(root) : undefined;
  // The targets are given out here, one after the other: on a dry run nothing is taken, and two features
  // asked one by one would both be told the same free id.
  let featureNumber = Number(freeFeatureId(root, places).slice('FEAT-'.length));
  const batchNumber = new Map<string, number>();
  const todoNumberOf = new Map<string, number>();
  const renumbered: Renumbered[] = [];
  const refused: string[] = [];
  for (const clash of clashes.filter((c) => c.place.isDefault)) {
    try {
      if (clash.kind === 'feature') {
        renumbered.push(renumberFeature(root, clash.mine, { ...opts, to: `FEAT-${String(featureNumber).padStart(4, '0')}` }, places, carried));
        featureNumber++;
      } else if (clash.kind === 'batch') {
        const day = clash.mine.slice(0, 10);
        const n = batchNumber.get(day) ?? Number(BATCH_RE.exec(freeBatchName(root, day, places))![4]);
        renumbered.push(renumberBatch(root, clash.mine, { ...opts, to: `${day}_${n}` }, places, carried));
        batchNumber.set(day, n + 1);
      } else {
        const batch = clash.mine.slice(0, clash.mine.indexOf('/'));
        const n = todoNumberOf.get(batch) ?? freeTodoNumber(root, batch, places);
        renumbered.push(renumberTodo(root, clash.mine, { ...opts, to: String(n) }, places, carried));
        todoNumberOf.set(batch, n + 1);
      }
    } catch (error) {
      // Not this checkout's to renumber now (a todo in work elsewhere): said, and the others go on.
      if (!(error instanceof Refused)) throw error;
      refused.push(`${clash.kind} ${clash.mine}: not renumbered — ${error.message}`);
      continue;
    }
    if (carried !== undefined) {
      for (const doc of carried) {
        doc.text = doc.next;
        doc.mentions = 0;
      }
    }
  }
  // On a dry run nothing moved, so a later renumbering still sees the folders an earlier one would have
  // moved: say its paths as they will be.
  if (opts.dryRun === true) {
    const earlier: Moved[] = [];
    for (const result of renumbered) {
      for (const file of result.rewritten) file.path = after(file.path, earlier);
      for (const line of result.unsure) line.path = after(line.path, earlier);
      for (const line of result.read ?? []) line.path = after(line.path, earlier);
      earlier.push(...result.moved);
    }
  }
  const left = clashes.filter((c) => !c.place.isDefault).map((c) => `${c.kind} ${c.mine}: also ${c.theirs} ${c.place.where} — one of the two renumbers: \`novadev renumber ${c.kind} ${c.mine}\` here, or the same there`);
  return { renumbered, left, refused };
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
      const { renumbered, left, refused } = renumberClashes(root, { dryRun, ...(by !== undefined ? { by } : {}) });
      console.log(
        JSON.stringify(
          {
            ...said,
            renumbered,
            ...(refused.length + left.length > 0 ? { left: [...refused, ...left] } : {}),
            ...(renumbered.length === 0 && refused.length === 0 ? { nothing: 'No number of this branch is taken by something else on the default branch.' } : {}),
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
