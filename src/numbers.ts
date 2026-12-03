// The numbers a project hands out — a feature's id (`FEAT-NNNN`), a batch's name (`YYYY-MM-DD_N`), a todo's
// number in its batch (`NN-<slug>`) — and who else already holds one.
//
// Each used to be "one past the highest in THIS checkout". Parallel worktrees cannot see each other's
// checkout, so three of them each made `FEAT-0001`, and two each made batch `2026-11-29_1` with a todo `01`.
// Git merges such branches without a conflict: the folders differ by slug. What is left is two features with
// one id, or one batch folder in which `<batch>/01` names two todos, and nothing said so before the merge.
//
// Three things live here, because all three need the same view of "what do the others hold":
//
//   - the NEXT FREE number looks at this checkout, at the checkout of every other worktree of the clone
//     (so a folder nobody committed yet counts), and at every local branch no worktree has checked out;
//   - the AUDIT `novadev sync` and `novadev doctor` run: two todos with one number in a batch, a number of
//     this branch that the default branch gave to something else (a PROBLEM: the merge would break it), and
//     a number a sibling worktree or branch also took (told, not refused: one of the two renumbers);
//   - the CLASHES themselves, as data, for `novadev renumber clashes`.
//
// It cannot see another clone, nor a branch that exists only on a remote: for those the audit is the net.
// Outside git everything here answers as it did before: this checkout only.
import { existsSync, realpathSync } from 'node:fs';
import { join, relative } from 'node:path';
import { projectDefaultBranch } from './branch.ts';
import { filesAddedSince, foldersAtRef, headSummary, localBranches, mergeBase, worktreeList } from './git.ts';
import { BATCH_COMPLETE_FILE, BATCH_RE, FEATURE_DIR_RE, ROOT_DIR_NAME, byCodePoint, listDirs, novadevDir } from './lib.ts';
import { insideWorktree, samePlace } from './registry.ts';

/** A todo folder's number: `01-fix-login` → `01`. A folder without one (a hand-made name) has none. */
const TODO_NUMBER_RE = /^(\d+)-/;

/** What one place holds: its feature folders, and per batch — in `todos/` and in the archive — its todo folders. */
export type Holdings = {
  readonly features: readonly string[];
  readonly batches: ReadonlyMap<string, readonly string[]>;
  /** The batch names that are in the ARCHIVE there. A name can be in `todos/` too: then one name has two batches. */
  readonly archived: ReadonlySet<string>;
  /** The batches in `todos/` there — not the archive — with their todo folders. */
  readonly open: ReadonlyMap<string, readonly string[]>;
};

/** Another place of the same clone, and what it holds. */
export type Place = Holdings & {
  /** Where it is, as a message says it: `in worktree /path (branch x)`, `on branch x`, `on the default branch main`. */
  readonly where: string;
  readonly branch: string | null;
  /** The committed tip of the project's default branch — what a task branch will be merged into. */
  readonly isDefault: boolean;
  /** Its files are a checkout somebody can work in (another worktree) — not only commits of a branch. */
  readonly checkout: boolean;
};

export const todoNumber = (folder: string): string | null => TODO_NUMBER_RE.exec(folder)?.[1] ?? null;
export const featureIdOf = (folder: string): string | null => FEATURE_DIR_RE.exec(folder)?.[1] ?? null;

/**
 * What the checkout at `nd` holds, read from its files — committed or not. An archived batch is named
 * without its todos: its name is what it still owns, and a project's archive is too large to open in
 * every worktree on every `novadev sync`.
 */
export function holdingsHere(nd: string): Holdings {
  const batches = new Map<string, string[]>();
  const archived = new Set<string>();
  const open = new Map<string, string[]>();
  const collect = (dir: string, withTodos: boolean) => {
    for (const batch of listDirs(dir)) {
      if (!BATCH_RE.test(batch)) continue;
      const todos = withTodos ? listDirs(join(dir, batch)) : [];
      batches.set(batch, [...(batches.get(batch) ?? []), ...todos]);
      if (withTodos) open.set(batch, todos);
      else archived.add(batch);
    }
  };
  collect(join(nd, 'todos'), true);
  for (const year of listDirs(join(nd, 'archive'))) {
    collect(join(nd, 'archive', year, 'todos'), false);
    collect(join(nd, 'archive', year), false); // pre-0.6.0: batches sat directly under the year
  }
  return { features: listDirs(join(nd, 'knowledge', 'features')).filter((name) => FEATURE_DIR_RE.test(name)), batches, archived, open };
}

/** What the tree of `ref` holds, asked of git. Null when git cannot tell. */
function holdingsAtRef(root: string, ref: string): Holdings | null {
  const folders = foldersAtRef(root, ref, [`${ROOT_DIR_NAME}/knowledge/features`, `${ROOT_DIR_NAME}/todos`, `${ROOT_DIR_NAME}/archive`]);
  if (folders === null) return null;
  const features: string[] = [];
  const batches = new Map<string, string[]>();
  const archived = new Set<string>();
  const open = new Map<string, string[]>();
  for (const path of folders) {
    const parts = path.split('/').slice(1); // without `.novadev`
    if (parts[0] === 'knowledge' && parts.length === 3 && FEATURE_DIR_RE.test(parts[2]!)) features.push(parts[2]!);
    // todos/<batch>[/<todo>], archive/<year>/todos/<batch>[/<todo>], and the older archive/<year>/<batch>[/<todo>]
    const at = parts[0] === 'todos' ? 1 : parts[0] === 'archive' ? (parts[2] === 'todos' ? 3 : 2) : -1;
    const batch = at < 0 ? undefined : parts[at];
    if (batch === undefined || !BATCH_RE.test(batch)) continue;
    if (parts[0] === 'archive') archived.add(batch);
    if (parts.length === at + 1) batches.set(batch, batches.get(batch) ?? []);
    if (parts.length === at + 2) batches.set(batch, [...(batches.get(batch) ?? []), parts[at + 1]!]);
    if (parts[0] === 'todos' && parts.length === at + 1) open.set(batch, open.get(batch) ?? []);
    if (parts[0] === 'todos' && parts.length === at + 2) open.set(batch, [...(open.get(batch) ?? []), parts[at + 1]!]);
  }
  return { features, batches, archived, open };
}

/**
 * Every other place of this clone: the checkout of each other worktree (what is on disk there, committed or
 * not), each local branch no worktree has checked out, and — when this checkout is on another branch — the
 * committed tip of the default branch. Empty outside git.
 *
 * The project may sit below its repository's top (`repo/app/.novadev`): the same folder is looked for in
 * each worktree, and a worktree is "this one" by containment, never by equality.
 */
export function otherPlaces(root: string): Place[] {
  const worktrees = worktreeList(root);
  if (worktrees === null) return [];
  const live = worktrees.filter((w) => !w.bare);
  // The deepest top that contains this project root: a worktree may live inside the main checkout's folder.
  const mine = live.filter((w) => insideWorktree(root, w.path)).sort((a, b) => b.path.length - a.path.length)[0];
  if (mine === undefined) return [];
  const below = relative(real(mine.path), real(root));
  const places: Place[] = [];
  // The branches whose checkout was read from its files. A worktree whose folder is gone (deleted without
  // `git worktree prune`) does not answer for its branch: git is asked for that branch instead.
  const read = new Set<string>(mine.branch === null ? [] : [mine.branch]);
  for (const w of live) {
    if (samePlace(w.path, mine.path)) continue;
    const there = join(w.path, below);
    if (!existsSync(join(there, ROOT_DIR_NAME))) {
      // Its branch is asked below. On a detached HEAD there is no branch: git still names the commit, so that is asked.
      const holdings = w.branch === null && w.head !== null ? holdingsAtRef(root, w.head) : null;
      if (holdings !== null) places.push({ ...holdings, where: `in commit ${w.head!.slice(0, 7)} of a worktree whose folder is gone (${w.path})`, branch: null, isDefault: false, checkout: false });
      continue;
    }
    if (w.branch !== null) read.add(w.branch);
    places.push({ ...holdingsHere(novadevDir(there)), where: `in worktree ${w.path}${w.branch === null ? '' : ` (branch ${w.branch})`}`, branch: w.branch, isDefault: false, checkout: true });
  }
  for (const branch of localBranches(root) ?? []) {
    if (read.has(branch)) continue;
    const holdings = holdingsAtRef(root, branch);
    if (holdings !== null) places.push({ ...holdings, where: `on branch ${branch}`, branch, isDefault: false, checkout: false });
  }
  const base = projectDefaultBranch(root);
  if (base !== null && headSummary(root)?.branch !== base) {
    const holdings = holdingsAtRef(root, base);
    if (holdings !== null) places.push({ ...holdings, where: `on the default branch ${base}`, branch: base, isDefault: true, checkout: false });
  }
  return places;
}

/** The path with its symlinks resolved, so two spellings of one folder compare; the path itself when it is not there. */
function real(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

// ---------------------------------------------------------------------------
// The next free number
// ---------------------------------------------------------------------------

/** The next feature id nobody in the clone holds: one past the highest here, in every other worktree, and on every local branch. */
export function freeFeatureId(root: string, places: readonly Place[] = otherPlaces(root)): string {
  let max = 0;
  for (const holdings of [holdingsHere(novadevDir(root)), ...places]) {
    for (const folder of holdings.features) max = Math.max(max, Number(featureIdOf(folder)!.slice('FEAT-'.length)));
  }
  return `FEAT-${String(max + 1).padStart(4, '0')}`;
}

/**
 * The next batch name of `today` nobody in the clone holds: `YYYY-MM-DD_N` with N one past the highest
 * same-day batch — in `todos/` and in the archive (an archived batch still owns its number: reusing it
 * would make the new batch un-archivable), here and in every other place.
 */
export function freeBatchName(root: string, today: string, places: readonly Place[] = otherPlaces(root)): string {
  let max = 0;
  for (const holdings of [holdingsHere(novadevDir(root)), ...places]) {
    for (const batch of holdings.batches.keys()) {
      if (batch.startsWith(`${today}_`)) max = Math.max(max, Number(BATCH_RE.exec(batch)![4]));
    }
  }
  return `${today}_${max + 1}`;
}

/** The next todo number of `batch` nobody holds: one past the highest in that batch, here and wherever else it exists. */
export function freeTodoNumber(root: string, batch: string, places: readonly Place[] = otherPlaces(root)): number {
  let max = 0;
  for (const holdings of [holdingsHere(novadevDir(root)), ...places]) {
    for (const folder of holdings.batches.get(batch) ?? []) max = Math.max(max, Number(todoNumber(folder) ?? 0));
  }
  return max + 1;
}

// ---------------------------------------------------------------------------
// Clashes
// ---------------------------------------------------------------------------

/**
 * One number held twice.
 * - `feature`: this checkout's feature folder `mine` and `theirs` in `place` carry one id;
 * - `batch`: `place` has a batch of this name that is another batch (it was made there, not shared);
 * - `todo`: in a batch both have, `mine` and `theirs` carry one number.
 */
export type Clash = {
  readonly kind: 'feature' | 'batch' | 'todo';
  /** The feature folder, the batch, or `<batch>/<todo folder>` of this checkout. */
  readonly mine: string;
  /** The same at the other place. */
  readonly theirs: string;
  readonly place: Place;
  /**
   * A batch only: the other place has this name in its ARCHIVE, and this checkout's batch in `todos/`
   * holds todos this branch added (`added`: they were not in `todos/` where the branch left the default
   * branch). `mergeFirst`: this checkout still carries, in `todos/`, todos that were there — the merge
   * of the default branch moves them to the archive; what is left is then renamed. `addedFiles`: files
   * this branch added to such a carried todo; git cannot move them with the rest, and stops on them.
   */
  readonly archived?: { readonly added: readonly string[]; readonly mergeFirst: boolean; readonly addedFiles?: readonly string[] };
};

/** Two todo folders of one batch in `todos/` of this checkout that carry one number: `<batch>/01` names both. */
export type SharedNumber = { readonly batch: string; readonly number: string; readonly todos: readonly string[] };

/** The todos of this checkout's open batches that share a number. A finished batch (`completed.md`) is history: left alone. */
export function sharedTodoNumbers(nd: string): SharedNumber[] {
  const out: SharedNumber[] = [];
  const todos = join(nd, 'todos');
  for (const batch of listDirs(todos)) {
    if (!BATCH_RE.test(batch) || existsSync(join(todos, batch, BATCH_COMPLETE_FILE))) continue;
    const byNumber = new Map<string, string[]>();
    for (const folder of listDirs(join(todos, batch))) {
      const number = todoNumber(folder);
      if (number !== null) byNumber.set(number, [...(byNumber.get(number) ?? []), folder]);
    }
    for (const [number, folders] of byNumber) if (folders.length > 1) out.push({ batch, number, todos: [...folders].sort(byCodePoint) });
  }
  return out;
}

/**
 * The numbers of this checkout that another place gave to something else.
 *
 * A number counts only when it is NEW here — made on this branch. A folder the default branch already has
 * under the same name is not this branch's doing; nor is a folder that was there, under the very same name,
 * where this branch left the default branch (the merge base): if the default branch renumbered, renamed or
 * archived it since, the merge moves it here too. Against the default branch, a number that existed where
 * the two parted is not a clash either — one side renamed a folder; nobody took a number twice.
 */
export function numberClashes(root: string, places: readonly Place[] = otherPlaces(root)): Clash[] {
  // On the default branch there is nothing to renumber here: a clash is the task branch's to cure, and its
  // own `novadev sync` says so there.
  const defaultBranch = projectDefaultBranch(root);
  if (defaultBranch !== null && headSummary(root)?.branch === defaultBranch) return [];
  const nd = novadevDir(root);
  const here = holdingsHere(nd);
  const openBatches = new Set(listDirs(join(nd, 'todos')).filter((name) => BATCH_RE.test(name)));
  const base = places.find((place) => place.isDefault) ?? null;
  let parted: { commit: string; holdings: Holdings } | null | undefined; // the merge base, asked once and only when needed
  const partedHere = (): { commit: string; holdings: Holdings } | null => {
    if (parted === undefined) {
      const commit = base === null || base.branch === null ? null : mergeBase(root, 'HEAD', base.branch);
      const holdings = commit === null ? null : holdingsAtRef(root, commit);
      parted = commit === null || holdings === null ? null : { commit, holdings };
    }
    return parted;
  };
  const atMergeBase = (): Holdings | null => partedHere()?.holdings ?? null;
  // Was this folder there, under this very name, where the branch left the default branch? Then this branch
  // did not make it. False when git cannot tell.
  const wasThere = {
    feature: (folder: string): boolean => atMergeBase()?.features.includes(folder) === true,
    todo: (batch: string, folder: string): boolean => (atMergeBase()?.open.get(batch) ?? []).includes(folder),
  };
  const clashes: Clash[] = [];
  for (const place of places) {
    // The checkout of the default branch says nothing its committed tip does not: one report, not two.
    if (!place.isDefault && base !== null && place.branch === base.branch) continue;
    for (const mine of here.features) {
      const id = featureIdOf(mine)!;
      if (place.features.includes(mine) || base?.features.includes(mine) || wasThere.feature(mine)) continue;
      const theirs = place.features.find((folder) => featureIdOf(folder) === id);
      if (theirs === undefined) continue;
      // A sibling that only carries what the default branch has is not a second owner: that clash is told once,
      // against the default branch.
      if (!place.isDefault && base?.features.includes(theirs)) continue;
      // Not a clash when the id was there where the two parted: one side renamed the folder. But once the
      // default branch is merged in, the merge base IS its tip — then both owners are in this checkout, and
      // that is the clash itself, not a rename.
      if (place.isDefault && !here.features.includes(theirs) && atMergeBase()?.features.some((folder) => featureIdOf(folder) === id)) continue;
      clashes.push({ kind: 'feature', mine, theirs, place });
    }
    for (const batch of openBatches) {
      const theirTodos = place.batches.get(batch);
      if (theirTodos === undefined) continue;
      // The default branch has ARCHIVED a batch of this name. A batch does not come back from the archive:
      // whatever this checkout's batch in `todos/` holds beyond it would land as a second batch of one name
      // (and `novadev sync` there would stop on the day it is due). This is asked of the folders, never of
      // the merge base: it holds before the default branch is merged in and after.
      if (place.isDefault && place.archived.has(batch)) {
        const mine = here.open.get(batch) ?? [];
        // Added here: not in todos/ where the branch left the default branch. A folder name says nothing: a
        // second clone may have filed a todo of the same name. Only when git cannot tell, the archived
        // batch's folder names are asked instead.
        const at = partedHere();
        const added = mine.filter((folder) => (at === null ? !theirTodos.includes(folder) : !wasThere.todo(batch, folder)));
        if (added.length === 0) continue;
        const carried = mine.filter((folder) => !added.includes(folder));
        const addedFiles = at === null || carried.length === 0 ? [] : (filesAddedSince(root, at.commit, carried.map((folder) => `${ROOT_DIR_NAME}/todos/${batch}/${folder}`)) ?? []);
        clashes.push({ kind: 'batch', mine: batch, theirs: batch, place, archived: { added, mergeFirst: carried.length > 0, ...(addedFiles.length > 0 ? { addedFiles } : {}) } });
        continue;
      }
      const found: Clash[] = [];
      for (const mine of here.batches.get(batch) ?? []) {
        const number = todoNumber(mine);
        if (number === null || theirTodos.includes(mine) || base?.batches.get(batch)?.includes(mine) || wasThere.todo(batch, mine)) continue;
        const theirs = theirTodos.find((folder) => todoNumber(folder) === number);
        if (theirs === undefined) continue;
        if (!place.isDefault && base?.batches.get(batch)?.includes(theirs)) continue;
        if (place.isDefault && !(here.batches.get(batch) ?? []).includes(theirs) && (atMergeBase()?.batches.get(batch) ?? []).some((folder) => todoNumber(folder) === number)) continue;
        found.push({ kind: 'todo', mine: `${batch}/${mine}`, theirs: `${batch}/${theirs}`, place });
      }
      if (found.length === 0) continue;
      // Two batches that only share a name — nothing of this one is over there — are told once, as batches.
      const shared = (here.batches.get(batch) ?? []).some((folder) => theirTodos.includes(folder));
      if (shared) clashes.push(...found);
      else clashes.push({ kind: 'batch', mine: batch, theirs: batch, place });
    }
  }
  return clashes;
}

/**
 * Where this branch left the default branch — the merge base — and what was there. Null on the default
 * branch, outside git, and when git cannot tell. A number that is not in it was made on this branch.
 */
export function partedAt(root: string, places: readonly Place[] = otherPlaces(root)): { commit: string; holdings: Holdings } | null {
  const base = places.find((place) => place.isDefault) ?? null;
  if (base === null || base.branch === null) return null;
  const commit = mergeBase(root, 'HEAD', base.branch);
  const holdings = commit === null ? null : holdingsAtRef(root, commit);
  return commit === null || holdings === null ? null : { commit, holdings };
}

/**
 * What this checkout carries that the default branch has MOVED since this branch left it: a batch or a todo
 * that is in `todos/` here and was in `todos/` where the branch left the default branch, under the very same
 * name, but is no longer in the default branch's `todos/` under that name — it was renamed, renumbered,
 * archived or removed there. The merge of the default branch moves it here too: it is not this branch's to
 * renumber, and renumbered here it would get a third name. Todos as `<batch>/<folder>`. Empty on the default
 * branch, and when git cannot tell.
 */
export function movedOnDefault(root: string, places: readonly Place[] = otherPlaces(root)): { batches: Set<string>; todos: Set<string> } {
  const out = { batches: new Set<string>(), todos: new Set<string>() };
  const base = places.find((place) => place.isDefault);
  const at = base === undefined ? null : partedAt(root, places);
  if (base === undefined || at === null) return out;
  for (const [batch, folders] of holdingsHere(novadevDir(root)).open) {
    const then = at.holdings.open.get(batch);
    if (then === undefined) continue;
    if (!base.open.has(batch)) out.batches.add(batch);
    for (const folder of folders) if (then.includes(folder) && !(base.open.get(batch) ?? []).includes(folder)) out.todos.add(`${batch}/${folder}`);
  }
  return out;
}

/** What `novadev sync` and `novadev doctor` say about the numbers: what breaks a merge, and what somebody must renumber. */
export function auditNumbers(root: string): { problems: string[]; actions: string[]; featureIds: string[]; archivedBatches: string[] } {
  const nd = novadevDir(root);
  const places = otherPlaces(root);
  const base = places.find((place) => place.isDefault) ?? null;
  const problems: string[] = [];
  const actions: string[] = [];
  const clashes = numberClashes(root, places);
  let parted: Holdings | null | undefined;
  const wasThere = (batch: string, folder: string): boolean => {
    if (parted === undefined) parted = partedAt(root, places)?.holdings ?? null;
    return (parted?.open.get(batch) ?? []).includes(folder);
  };
  for (const shared of sharedTodoNumbers(nd)) {
    // Both are on the default branch already: it is cured there, once — not in every branch that carries them.
    // So is a pair this branch did not make (both were there where it left the default branch): if the default
    // branch cured it since, the merge brings the cure; renumbered here too, the todo would get a third number.
    if (base !== null && shared.todos.every((folder) => base.batches.get(shared.batch)?.includes(folder) || wasThere(shared.batch, folder))) continue;
    // One of them clashes with the default branch: that is said below, as the problem it is.
    if (clashes.some((clash) => clash.kind === 'todo' && clash.place.isDefault && shared.todos.some((folder) => clash.mine === `${shared.batch}/${folder}`))) continue;
    actions.push(
      `todos/${shared.batch}: ${shared.todos.join(' and ')} share the number ${shared.number}, so "${shared.batch}/${shared.number}" names ${shared.todos.length} todos — ` +
        `give one a number of its own: \`novadev renumber todo ${shared.batch}/${shared.todos[shared.todos.length - 1]!}\``,
    );
  }
  for (const clash of clashes) {
    const cure = `\`novadev renumber ${clash.kind} ${clash.mine}\``;
    const what =
      clash.kind === 'feature'
        ? `knowledge/features/${clash.mine}: ${featureIdOf(clash.mine)} is ${clash.theirs} ${clash.place.where}`
        : clash.kind === 'batch'
          ? `todos/${clash.mine}: there is another batch of this name ${clash.place.where}${clash.archived !== undefined ? ', in its archive' : ''} (${(clash.place.batches.get(clash.mine) ?? []).slice(0, 3).join(', ')})`
          : `todos/${clash.mine}: "${clash.mine.split('/')[0]}/${todoNumber(clash.mine.split('/')[1]!)}" is ${clash.theirs.split('/')[1]} ${clash.place.where}`;
    if (clash.archived?.mergeFirst === true) {
      // This checkout still has, in todos/, what the default branch archived: its merge moves those; then the rest is renamed.
      const files = clash.archived.addedFiles ?? [];
      problems.push(
        `todos/${clash.mine}: ${clash.place.where} this batch is archived, and ${clash.archived.added.slice(0, 3).join(', ')} ${clash.archived.added.length === 1 ? 'was' : 'were'} added to it here — ` +
          `a batch does not come back from the archive, so the merge would leave one name with two batches. Merge the default branch in first (\`novadev worktree sync\`, or \`git merge ${clash.place.branch}\` and \`novadev sync --after-merge\`): it archives the rest here too. ` +
          (files.length > 0
            ? `This branch added ${files.length === 1 ? 'a file' : `${files.length} files`} to a todo the default branch archived (${files.slice(0, 3).join(', ')}${files.length > 3 ? ', …' : ''}): git stops on ${files.length === 1 ? 'it' : 'them'} in that merge ("CONFLICT (file location)") — move ${files.length === 1 ? 'it' : 'them'} into the same todo in the archive, then commit the merge. `
            : '') +
          `Then give what is left a name of its own: ${cure}`,
      );
    } else if (clash.place.isDefault) {
      const twice = clash.kind === 'batch' ? 'one name with two batches' : 'one number with two owners';
      problems.push(`${what} — the merge would leave ${twice}. Renumber yours on this branch, before the merge: ${cure} (\`novadev renumber clashes\` does every one)`);
    }
    else actions.push(`${what} — one of the two must be renumbered before both are merged: ${cure} here, or the same there`);
  }
  const featureIds = clashes.filter((clash) => clash.kind === 'feature' && clash.place.isDefault).map((clash) => featureIdOf(clash.mine)!);
  // The batches said here as a clash with the default branch's archive: `novadev doctor` says the same state
  // in its own words once both are in this checkout — one line per clash.
  const archivedBatches = clashes.filter((clash) => clash.archived !== undefined).map((clash) => clash.mine);
  return { problems, actions, featureIds, archivedBatches };
}

/**
 * `problems` without the "duplicate id" lines (links.ts) of the feature ids the numbers audit named as a
 * PROBLEM: with both owners in one checkout the two lines say one clash, and the audit's line also says
 * whose it is and the command — one line per number held twice.
 */
export function withoutDuplicateIds(problems: readonly string[], featureIds: readonly string[]): string[] {
  return problems.filter((line) => {
    const id = /: duplicate id (FEAT-\d+) /.exec(line)?.[1];
    return id === undefined || !featureIds.includes(id);
  });
}

// ---------------------------------------------------------------------------
// How a number is written, and what was renumbered since the last commit
// ---------------------------------------------------------------------------

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A feature id as a whole token: `FEAT-0001`, and the start of `FEAT-0001-slug` — never `FEAT-00011`, never `XFEAT-0001`. */
export const featureToken = (id: string): RegExp => new RegExp(`(?<![A-Za-z0-9])${escape(id)}(?![0-9])`, 'g');
/** A batch name as a whole token: never the start of `2026-10-01_10`. */
export const batchToken = (batch: string): RegExp => new RegExp(`(?<![0-9A-Za-z_-])${escape(batch)}(?![0-9])`, 'g');
/** A todo's full ref `<batch>/<folder>`: never the start of a todo with a longer slug. */
export const todoRefToken = (batch: string, folder: string): RegExp => new RegExp(`(?<![0-9A-Za-z_-])${escape(`${batch}/${folder}`)}(?![a-z0-9-])`, 'g');
/** A todo's short ref `<batch>/<NN>`: never the start of a full ref. */
export const todoShortToken = (batch: string, number: string): RegExp => new RegExp(`(?<![0-9A-Za-z_-])${escape(`${batch}/${number}`)}(?![0-9A-Za-z-])`, 'g');

/** One renumbering, as the rewrite of a text: every match of `from` becomes `to`. */
export type Rewrite = { from: RegExp; to: string };

/**
 * What was renumbered in this checkout since the last commit, read off the folders: a feature folder
 * the commit has and the checkout has not, while the same slug is here under another id; a batch whose
 * todos are here under another name; a todo that is in its batch under another number. `novadev renumber`
 * leaves exactly these. The knowledge audit asks, so that a page whose only change is the new number is
 * not taken for a page somebody rewrote without recording it. Empty when git cannot tell.
 */
export function renumberedSinceCommit(root: string): Rewrite[] {
  const then = holdingsAtRef(root, 'HEAD');
  if (then === null) return [];
  const now = holdingsHere(novadevDir(root));
  const out: Rewrite[] = [];
  const slugOf = (folder: string, head: string): string => folder.slice(head.length);
  for (const was of then.features) {
    if (now.features.includes(was)) continue;
    const id = featureIdOf(was)!;
    const is = now.features.find((folder) => !then.features.includes(folder) && slugOf(folder, featureIdOf(folder)!) === slugOf(was, id));
    if (is !== undefined) out.push({ from: featureToken(id), to: featureIdOf(is)! });
  }
  const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort(byCodePoint).join('/') === [...b].sort(byCodePoint).join('/');
  for (const [batch, todos] of then.batches) {
    const here = now.batches.get(batch);
    if (here === undefined) {
      // The whole batch moved: the same todo folders under a name the commit does not have.
      const is = [...now.batches].find(([name, folders]) => !then.batches.has(name) && folders.length > 0 && same(folders, todos));
      if (is !== undefined) out.push({ from: batchToken(batch), to: is[0] });
      continue;
    }
    for (const was of todos) {
      const number = todoNumber(was);
      if (number === null || here.includes(was)) continue;
      const is = here.find((folder) => !todos.includes(folder) && todoNumber(folder) !== null && slugOf(folder, todoNumber(folder)!) === slugOf(was, number));
      if (is === undefined) continue;
      out.push({ from: todoRefToken(batch, was), to: `${batch}/${is}` });
      out.push({ from: todoShortToken(batch, number), to: `${batch}/${todoNumber(is)!}` });
    }
  }
  return out;
}
