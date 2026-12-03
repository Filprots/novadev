// The few read-only questions novadev asks git. Each answers null when git cannot tell — no git,
// not a repository, no commit yet, or the file is not in the last commit — and callers then fall
// back to what the working tree alone says. Nothing here ever changes the repository.
//
// Most ask the project's own repository. `lastCommitDate` and the drift check's other questions
// (`lastCommit`, `lastCommitBetween`, `filesAtCommits`, `renamedFrom`) ask the repository that holds
// the path they are given, which may be another one nested inside the project.
import { spawnSync } from 'node:child_process';
import { realpathSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';

/**
 * stdout of a git command run in `root` (with `input` on its stdin, and `env` for its environment),
 * or null when it could not run or failed.
 */
function git(root: string, args: string[], input?: string, env?: NodeJS.ProcessEnv): string | null {
  try {
    const run = spawnSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      input,
      env: env ?? process.env,
      stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'ignore'],
      timeout: 30_000,
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    });
    return run.status === 0 && typeof run.stdout === 'string' ? run.stdout : null;
  } catch {
    return null;
  }
}

/** The variables that tie git to one repository, whatever folder it runs in. A git hook exports them. */
const REPOSITORY_VARIABLES = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_COMMON_DIR',
  'GIT_NAMESPACE',
];

/** This process's environment without REPOSITORY_VARIABLES: git then finds the repository from the folder it runs in. */
function discoveringEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([key]) => !REPOSITORY_VARIABLES.includes(key)));
}

/**
 * When the newest commit that changed `path` (absolute; a file or a folder) was made: its committer
 * date as git writes it (`%cI`, ISO 8601 with the committer's offset). Git is asked in the folder of
 * the path — a symbolic link is followed first — so the repository that HOLDS it answers, which may
 * be one nested inside the project: an independent clone the project's own repository ignores. Only
 * the first-parent line is walked, so a merge counts on the day it was made: a commit of a side
 * branch keeps the day it was made on, before the merge brought it in. `since` is an ISO 8601
 * instant: no older commit is looked for, so the search stays short. Null when no commit since then
 * changed the path, when git cannot tell (no git, not in a repository), and when the newest commit
 * that did is a shallow clone's oldest one: its parent was not fetched, so it seems to add every file.
 */
export function lastCommitDate(path: string, since: string): string | null {
  return lastCommit(path, since)?.date ?? null;
}

/** A commit as the drift check knows it: its full hash, its committer date (`%cI`) and its parents' hashes — two or more: a merge. */
export type CommitStamp = { commit: string; date: string; parents: string[] };

/** Where git is asked about `path` (absolute; a file or a folder): the folder that holds it, and the pathspec there. */
function askedIn(path: string): { cwd: string; spec: string } | null {
  try {
    const real = realpathSync(path);
    return statSync(real).isDirectory() ? { cwd: real, spec: '.' } : { cwd: dirname(real), spec: basename(real) };
  } catch {
    return null;
  }
}

/** The commits git printed in `%x01%H%x02%cI%x02%P` form, in its order. */
function commitStamps(out: string): CommitStamp[] {
  const found: CommitStamp[] = [];
  for (const m of out.matchAll(/\x01([0-9a-f]{40,64})\x02(\d{4}-\d{2}-\d{2}T[^\x02\s]+)\x02([0-9a-f ]*)/g)) {
    found.push({ commit: m[1]!, date: m[2]!, parents: m[3]!.trim().split(/\s+/).filter(Boolean) });
  }
  return found;
}

/**
 * The newest commit that changed `path`, as `lastCommitDate` finds it — with its hash and its
 * parents too, so the drift check can tell a merge and ask what it brought (`lastCommitBetween`).
 */
export function lastCommit(path: string, since: string): CommitStamp | null {
  const at = askedIn(path);
  if (at === null) return null;
  const env = discoveringEnv();
  // `since` is a whole instant: a day alone would take today's time of day, and miss that day's
  // earlier commits.
  const out = git(
    at.cwd,
    ['--literal-pathspecs', 'log', '-1', '--first-parent', `--since=${since}`, '--format=%x01%H%x02%cI%x02%P', '--', at.spec],
    undefined,
    env,
  );
  const found = out === null ? undefined : commitStamps(out)[0];
  if (found === undefined) return null;
  // No parent: the repository's first commit, or a shallow clone's oldest — which says nothing.
  if (found.parents.length === 0 && git(at.cwd, ['rev-parse', '--is-shallow-repository'], undefined, env)?.trim() === 'true') return null;
  return found;
}

/**
 * The newest commit that changed `path` among the commits reachable from one of `from` and from none
 * of `not` — what one side of a merge holds that the other does not (git's default history
 * simplification: a merge that took the path from one parent unchanged stands aside for that
 * parent's commits). Asked like `lastCommit`, in the folder of the path. `{ found: null }` when no
 * such commit changed it; null when git cannot tell (no git, a commit it does not have — another
 * repository's, or one a shallow clone did not fetch).
 */
export function lastCommitBetween(path: string, from: readonly string[], not: readonly string[]): { found: CommitStamp | null } | null {
  const at = askedIn(path);
  const hashes = [...from, ...not];
  if (at === null || from.length === 0 || !hashes.every((hash) => /^[0-9a-f]{40,64}$/.test(hash))) return null;
  const out = git(
    at.cwd,
    ['--literal-pathspecs', 'log', '-1', '--format=%x01%H%x02%cI%x02%P', ...from, ...not.map((hash) => `^${hash}`), '--', at.spec],
    undefined,
    discoveringEnv(),
  );
  return out === null ? null : { found: commitStamps(out)[0] ?? null };
}

/**
 * The text of files as commits hold them, in the repository that holds the folder `dir`: for each
 * `{ commit, path }` (the path relative to `dir`), the file's text in that commit, or null when the
 * commit has no such file. One call to git for all of them. Null when git cannot tell (no git, not
 * in a repository). Asked like `lastCommit`, without the variables a hook exports.
 */
export function filesAtCommits(dir: string, wanted: ReadonlyArray<{ commit: string; path: string }>): Array<string | null> | null {
  let real: string;
  try {
    real = realpathSync(dir);
    if (!statSync(real).isDirectory()) return null;
  } catch {
    return null;
  }
  const env = discoveringEnv();
  // The folder's path from the top of its repository: cat-file names a file from there.
  const prefix = git(real, ['rev-parse', '--show-prefix'], undefined, env);
  if (prefix === null) return null;
  if (wanted.length === 0) return [];
  const names = wanted.map(({ commit, path }) => `${commit}:${prefix.trim()}${path.replace(/\\/g, '/')}`);
  // A name with a line break cannot be asked on cat-file's input; it is "not there".
  const asked = names.map((name) => (/[\r\n]/.test(name) ? 'novadev-not-a-name' : name));
  let out: Buffer;
  try {
    const run = spawnSync('git', ['cat-file', '--batch'], {
      cwd: real,
      input: `${asked.join('\n')}\n`,
      env,
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 30_000,
      maxBuffer: 256 * 1024 * 1024,
      windowsHide: true,
    });
    if (run.status !== 0 || !Buffer.isBuffer(run.stdout)) return null;
    out = run.stdout;
  } catch {
    return null;
  }
  // Each answer: "<object> <type> <size>\n<size bytes>\n", or "<name> missing\n" (or "ambiguous").
  const texts: Array<string | null> = [];
  let at = 0;
  for (let i = 0; i < asked.length; i++) {
    const end = out.indexOf(0x0a, at);
    if (end < 0) return null;
    const head = /^[0-9a-f]{40,64} (\w+) (\d+)$/.exec(out.toString('utf8', at, end));
    at = end + 1;
    if (head === null) {
      texts.push(null);
      continue;
    }
    const size = Number(head[2]);
    texts.push(head[1] === 'blob' ? out.toString('utf8', at, at + size) : null);
    at += size + 1;
  }
  return texts;
}

/**
 * The path, relative to the folder `dir`, that the file `path` (relative to it too) had in the commit
 * `from`, when the change from `from` to `to` moved it there — as git's rename detection (`diff -M`)
 * sees it, within `dir`. Null when it was not moved, and when git cannot tell.
 */
export function renamedFrom(dir: string, from: string, to: string, path: string): string | null {
  let real: string;
  try {
    real = realpathSync(dir);
  } catch {
    return null;
  }
  if (![from, to].every((hash) => /^[0-9a-f]{40,64}$/.test(hash))) return null;
  const out = git(
    real,
    ['-c', 'core.quotePath=false', 'diff', '-z', '--name-status', '-M', '--diff-filter=R', '--relative', from, to, '--', '.'],
    undefined,
    discoveringEnv(),
  );
  if (out === null) return null;
  const fields = out.split('\0');
  for (let i = 0; i + 2 < fields.length; i += 3) {
    if (/^R\d*$/.test(fields[i]!) && fields[i + 2] === path.replace(/\\/g, '/')) return fields[i + 1]!;
  }
  return null;
}

/** True when `root` is inside a git work tree (and git runs at all). */
function inRepository(root: string): boolean {
  return git(root, ['rev-parse', '--is-inside-work-tree'])?.trim() === 'true';
}

/**
 * Where the repository is: the branch checked out (null when the head is detached) and the short
 * hash of the last commit (null before the first one). Null when `root` is not in a repository.
 */
export function headSummary(root: string): { branch: string | null; head: string | null } | null {
  if (!inRepository(root)) return null;
  const branch = git(root, ['symbolic-ref', '--quiet', '--short', 'HEAD'])?.trim() || null;
  const head = git(root, ['rev-parse', '--short', '--verify', '--quiet', 'HEAD^{commit}'])?.trim() || null;
  return { branch, head };
}

/**
 * Whether a folder is the top of a git work tree of its own: a repository nested in the project (an
 * independent clone, or a worktree of one), not just a folder of the project's repository. Asked
 * without the variables a hook exports, so the folder's own repository answers.
 */
export function isRepositoryTop(path: string): boolean {
  let real: string;
  try {
    real = realpathSync(path);
  } catch {
    return false;
  }
  const top = git(real, ['rev-parse', '--show-toplevel'], undefined, discoveringEnv())?.trim();
  if (!top) return false;
  try {
    return realpathSync(top) === real;
  } catch {
    return false;
  }
}

/**
 * The branch work lands on in the repository at `path`: `configured` when the project names one,
 * else the remote's default (`origin/HEAD`), else the first that exists of `init.defaultBranch`,
 * `main` and `master`. Null when git cannot tell — not a repository, or none of those branches
 * exists (a repository whose only branch has another name). `nested` asks the repository that holds
 * `path` rather than the project's own (a sub-repo), as `lastCommitDate` does.
 */
export function defaultBranch(path: string, configured: string | null = null, nested = false): string | null {
  const env = nested ? discoveringEnv() : undefined;
  if (git(path, ['rev-parse', '--is-inside-work-tree'], undefined, env)?.trim() !== 'true') return null;
  if (configured !== null && configured.trim() !== '') return configured.trim();
  const remote = git(path, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'], undefined, env)?.trim();
  if (remote) return remote.replace(/^origin\//, '');
  const named = git(path, ['config', '--get', 'init.defaultBranch'], undefined, env)?.trim();
  for (const name of [named, 'main', 'master']) {
    if (!name) continue;
    if (git(path, ['rev-parse', '--verify', '--quiet', `refs/heads/${name}^{commit}`], undefined, env) !== null) return name;
  }
  return null;
}

/**
 * Is `commit` (any name git resolves: a hash, a short hash) in the history of `ref`? Null when git
 * cannot tell: not a repository, or either name unknown to it. `nested` as in `defaultBranch`.
 */
export function isAncestor(path: string, commit: string, ref: string, nested = false): boolean | null {
  const env = nested ? discoveringEnv() : undefined;
  if (git(path, ['rev-parse', '--verify', '--quiet', `${commit}^{commit}`], undefined, env) === null) return null;
  if (git(path, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], undefined, env) === null) return null;
  try {
    const run = spawnSync('git', ['merge-base', '--is-ancestor', commit, ref], {
      cwd: path,
      env: env ?? process.env,
      stdio: 'ignore',
      timeout: 30_000,
      windowsHide: true,
    });
    if (run.status === 0) return true;
    if (run.status === 1) return false;
    return null;
  } catch {
    return null;
  }
}

/**
 * Does the tree of `ref` hold the file `rel` (relative to `root`)? Null outside a repository or when
 * `ref` is unknown.
 */
export function fileOnBranch(root: string, ref: string, rel: string): boolean | null {
  if (!inRepository(root)) return null;
  if (git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) === null) return null;
  return git(root, ['cat-file', '-e', `${ref}:./${rel.replace(/\\/g, '/')}`]) !== null;
}

/** True when `hash` names a commit of the repository at `path` (`nested` as in `defaultBranch`). */
export function hasCommit(path: string, hash: string, nested = false): boolean | null {
  const env = nested ? discoveringEnv() : undefined;
  if (git(path, ['rev-parse', '--is-inside-work-tree'], undefined, env)?.trim() !== 'true') return null;
  const out = git(path, ['cat-file', '--batch-check'], `${hash}\n`, env);
  if (out === null) return null;
  return / commit \d+$/.test(out.trim());
}

/**
 * The repository's common git folder, absolute: the one every worktree of it shares (`.git` of the
 * main checkout). Null outside a repository.
 */
export function commonGitDir(root: string): string | null {
  return git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir'])?.trim() || null;
}

/** One worktree of a repository, as `git worktree list --porcelain` describes it. */
export type Worktree = { path: string; head: string | null; branch: string | null; bare: boolean; main: boolean };

/** Every worktree of the repository at `root`, the main checkout first. Null outside a repository. */
export function worktreeList(root: string): Worktree[] | null {
  const out = git(root, ['worktree', 'list', '--porcelain']);
  if (out === null) return null;
  const list: Worktree[] = [];
  for (const block of out.split(/\n\n+/)) {
    const lines = block.split('\n').filter(Boolean);
    const path = lines.find((line) => line.startsWith('worktree '))?.slice('worktree '.length);
    if (!path) continue;
    const head = lines.find((line) => line.startsWith('HEAD '))?.slice(5) ?? null;
    const ref = lines.find((line) => line.startsWith('branch '))?.slice(7) ?? null;
    list.push({
      path,
      head,
      branch: ref === null ? null : ref.replace(/^refs\/heads\//, ''),
      bare: lines.includes('bare'),
      main: list.length === 0,
    });
  }
  return list;
}

/** The local branches of the repository at `root`, by name. Null outside a repository. */
export function localBranches(root: string): string[] | null {
  const out = git(root, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']);
  return out === null ? null : out.split('\n').map((line) => line.trim()).filter(Boolean);
}

/**
 * The folders under `paths` in the tree of `ref`, every level of them, as paths relative to `root` (the
 * project root, which may sit below the repository's top). Null when git cannot tell: not a repository, or
 * a ref it does not know. A path the ref does not have gives no line.
 */
export function foldersAtRef(root: string, ref: string, paths: readonly string[]): string[] | null {
  const out = git(root, ['ls-tree', '-r', '-d', '--name-only', '-z', ref, '--', ...paths]);
  return out === null ? null : out.split('\0').filter(Boolean);
}

/**
 * The tracked files under `root` that hold `text`, as paths relative to it, without those under `except`.
 * Empty when none does — and when git cannot tell (not a repository).
 */
export function filesMentioning(root: string, text: string, except: string): string[] {
  const out = git(root, ['grep', '-l', '-z', '-F', '-e', text, '--', '.', `:(exclude)${except}`]);
  return out === null ? [] : out.split('\0').filter(Boolean);
}

/**
 * The files under `paths` that were added between `commit` and HEAD, as paths relative to `root`. Null when
 * git cannot tell.
 */
export function filesAddedSince(root: string, commit: string, paths: readonly string[]): string[] | null {
  if (paths.length === 0) return [];
  const out = git(root, ['diff', '--name-only', '--relative', '--diff-filter=A', '-z', commit, 'HEAD', '--', ...paths]);
  return out === null ? null : out.split('\0').filter(Boolean);
}

/** The newest commit both `a` and `b` have in their history. Null when git cannot tell, or they share none. */
export function mergeBase(root: string, a: string, b: string): string | null {
  return git(root, ['merge-base', a, b])?.trim() || null;
}

/**
 * What is not committed, as `git status --porcelain` prints it — two status letters, a space, the
 * path — one line per entry, untracked files included, folders of untracked files collapsed.
 * Empty when the tree is clean; null when git cannot tell.
 */
export function dirtyPaths(root: string): string[] | null {
  if (!inRepository(root)) return null;
  const out = git(root, ['status', '--porcelain', '--untracked-files=normal']);
  return out === null ? null : out.split('\n').filter((line) => line.trim() !== '');
}

/** A file's content in the last commit. `rel` is relative to `root`. */
export function fileAtHead(root: string, rel: string): string | null {
  return git(root, ['show', `HEAD:./${rel.replace(/\\/g, '/')}`]);
}

/**
 * A file's content in the tree of `ref` (a branch, a commit). `rel` is relative to `root`. Null when
 * the file is not there, `ref` is unknown, or git cannot tell.
 */
export function fileAtRef(root: string, ref: string, rel: string): string | null {
  return git(root, ['show', `${ref}:./${rel.replace(/\\/g, '/')}`]);
}

/**
 * Every file under `rel` (relative to `root`) that the last commit holds and that has not changed
 * since — not in the index, not in the working tree — as absolute paths. In a repository with no
 * commit yet, nothing is unchanged: the empty set. Null when git cannot tell (no git, not a
 * repository).
 */
export function unchangedSinceHead(root: string, rel: string): Set<string> | null {
  if (!inRepository(root)) return null;
  if (git(root, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']) === null) return new Set();
  const committed = git(root, ['ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', rel]);
  const changed = git(root, ['diff', '--name-only', '-z', '--relative', 'HEAD', '--', rel]);
  if (committed === null || changed === null) return null;
  const moved = new Set(changed.split('\0').filter(Boolean).map((path) => resolve(root, path)));
  return new Set(
    committed
      .split('\0')
      .filter(Boolean)
      .map((path) => resolve(root, path))
      .filter((path) => !moved.has(path)),
  );
}

/**
 * The files each commit changed, as paths relative to `root` — only files inside it — keyed by the
 * hash as it was given (a record may shorten it). A merge counts what it brought in over its first
 * parent; a move counts both its old and its new path. A hash git does not know as a commit is left
 * out: another repository's commit, a typo, or a short hash two objects share. So is a commit whose
 * parent a shallow clone did not fetch: git would list every file of the project as changed by it.
 * Null when git cannot tell (no git, not a repository). `nested` asks the repository that holds `root`
 * (a sub-repo), as `defaultBranch` does.
 */
export function commitPaths(root: string, hashes: readonly string[], nested = false): Map<string, string[]> | null {
  const env = nested ? discoveringEnv() : undefined;
  if (git(root, ['rev-parse', '--is-inside-work-tree'], undefined, env)?.trim() !== 'true') return null;
  const given = [...new Set(hashes)].filter((hash) => /^[0-9a-f]{4,64}$/i.test(hash));
  const out = new Map<string, string[]>();
  if (given.length === 0) return out;

  // One call resolves every hash: "<full hash> commit <size>", or "<hash> missing" / "ambiguous".
  const checked = git(root, ['cat-file', '--batch-check'], given.join('\n') + '\n', env);
  if (checked === null) return null;
  const full = new Map<string, string>();
  checked.split('\n').forEach((line, i) => {
    const match = /^([0-9a-f]{40,64}) commit \d+$/.exec(line.trim());
    if (match && given[i] !== undefined) full.set(given[i]!, match[1]!);
  });
  if (full.size === 0) return out;

  // One more call lists the files of all of them, with each commit's parents. -z keeps every file
  // name exactly as it is.
  const shallow = git(root, ['rev-parse', '--is-shallow-repository'], undefined, env)?.trim() === 'true';
  const listed = git(
    root,
    [
      '-c', 'core.quotePath=false',
      'log', '--no-walk=unsorted', '--stdin', '-z', '--format=%x01%H%x02%P',
      '--name-only', '--relative', '--no-renames', '-m', '--first-parent',
    ],
    [...new Set(full.values())].join('\n') + '\n',
    env,
  );
  if (listed === null) return null;
  const files = new Map<string, Set<string>>();
  for (const chunk of listed.split('\x01').slice(1)) {
    const [head = '', ...names] = chunk.split('\0');
    const [sha = '', parents = ''] = head.split('\x02');
    // In a shallow clone, a commit with no parent is (almost always) one whose parent was not
    // fetched, not a real first commit: what it changed is unknown.
    if (shallow && parents.trim() === '') continue;
    const set = files.get(sha.trim()) ?? new Set<string>();
    for (const name of names) {
      const path = name.replace(/^\n/, '');
      if (path !== '') set.add(path);
    }
    files.set(sha.trim(), set);
  }
  for (const [hash, sha] of full) {
    const changed = files.get(sha);
    if (changed) out.set(hash, [...changed].sort());
  }
  return out;
}
