// `novadev links` — validate the novadev link graph; `--fix` regenerates derived content.
//
// The graph only stays true because each edge has ONE authored direction and one
// derived direction. Authored (by an agent, in prose): a record/brief's
// `**Feature:**` and `**Commits:**` lines. Derived (regenerated here): every
// feature's work.md and tests.md — concepts of the knowledge bundle, so each carries its
// Open Knowledge Format frontmatter. Nothing has to be updated in two places, so backlinks
// cannot silently rot. (The bundle's index.md files are derived by knowledge.ts.)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DERIVED_ACTOR, FEATURES_DIR, TEST_HISTORY_TYPE, WORK_HISTORY_TYPE } from './knowledge.ts';
import {
  FEATURE_DIR_RE,
  FEATURE_ID_RE,
  FEATURE_LIST_KEYS,
  FEATURE_REF_KEYS,
  FEATURE_REQUIRED_KEYS,
  FEATURE_STATUS_KEY,
  FEATURE_STATUSES,
  KNOWLEDGE_DIR,
  RECORD_CONFIRMED,
  RECORD_NEEDSTEST,
  TEST_PLAN_FILE,
  TEST_PLAN_REQUIRED_KEYS,
  TEST_STATUSES,
  WORK_LOCK_FILE,
  type Feature,
  type Fix,
  type TestRound,
  type TestTask,
  type TodoRef,
  applyFix,
  blockBegin,
  blockEnd,
  blockTrouble,
  featureIdsIn,
  featuresDir,
  listAllTodos,
  listFeatures,
  listFiles,
  listTestRounds,
  listTestTasks,
  novadevDir,
  readField,
  readManifest,
  requireProjectRoot,
  textValue,
  todoState,
  writeBlock,
} from './lib.ts';
import { hasCommit } from './git.ts';
import { readFrontmatterText, splitFrontmatter, yamlFlowMap, yamlString } from './okf.ts';
import { type CommitRef, commitRefsIn, listSubrepos, parseCommitsSince, repoNamesIn } from './subrepos.ts';

/** How a message names a feature's folder: by its place in `.novadev/`. */
const FEATURES = `${KNOWLEDGE_DIR}/${FEATURES_DIR}`;

export type { Fix } from './lib.ts';
export type Audit = { problems: string[]; notes: string[]; fixes: Fix[] };

type TodoLinks = {
  todo: TodoRef;
  state: string;
  shown: string;
  date: string;
  featureIds: string[];
  /** The commits the record names, as written: `abc1234`, or `irrippr@abc1234` for a sub-repo's. */
  commits: string[];
  refs: CommitRef[];
  /** The sub-repos a `**Repos:**` line names. */
  repos: string[];
  hasFeatureField: boolean;
  hasRecord: boolean;
  /** The `**Test:**` ref inside ai_needstest.md / ai_confirmed.md, when present. */
  testRef: string;
};

export function auditLinks(root: string): Audit {
  const nd = novadevDir(root);
  const problems: string[] = [];
  const notes: string[] = [];
  const fixes: Fix[] = [];

  const features = listFeatures(nd);
  const byId = new Map<string, Feature>();
  for (const f of features) {
    if (byId.has(f.id)) {
      // The wording up to the id is read by numbers.ts (`withoutDuplicateIds`): on a task branch its audit says this clash, with whose it is.
      problems.push(`${FEATURES}/${f.file}: duplicate id ${f.id} (also ${byId.get(f.id)!.file}) — one of the two takes another id: \`novadev renumber feature ${f.file}\``);
      continue;
    }
    byId.set(f.id, f);
  }

  // --- feature files: naming, novadev's keys, cross-references ---
  // (The Open Knowledge Format side — type, description, the stamps — is knowledge.ts's to judge.)
  for (const f of features) {
    const m = f.file.match(FEATURE_DIR_RE);
    const id = textValue(f.fm.id);
    if (!m) {
      problems.push(`${FEATURES}/${f.file}: folder must be named FEAT-NNNN-<kebab-slug>`);
    } else if (id && m[1] !== id) {
      problems.push(`${FEATURES}/${f.file}: folder id ${m[1]} does not match frontmatter id ${id}`);
    }
    if (readFrontmatterText(f.text).state !== 'ok') continue; // knowledge.ts reports the frontmatter itself
    for (const key of FEATURE_REQUIRED_KEYS) {
      if (textValue(f.fm[key]) === '') problems.push(`${FEATURES}/${f.file}: frontmatter missing "${key}"`);
    }
    for (const key of FEATURE_LIST_KEYS) {
      const value = f.fm[key];
      if (value !== undefined && value !== null && !(Array.isArray(value) && value.every((v) => typeof v === 'string'))) {
        problems.push(`${FEATURES}/${f.file}: "${key}" must be a YAML list, like [${key === 'touches' ? 'src/auth/, src/login.ts' : key === 'tags' ? 'login, auth' : 'FEAT-0003'}]`);
      }
    }
    if (id && !FEATURE_ID_RE.test(id)) {
      problems.push(`${FEATURES}/${f.file}: id "${id}" must look like FEAT-0001`);
    }
    if (f.status && !(FEATURE_STATUSES as readonly string[]).includes(f.status)) {
      problems.push(
        `${FEATURES}/${f.file}: ${FEATURE_STATUS_KEY} "${f.status}" — one of: ${FEATURE_STATUSES.join(', ')}`,
      );
    }
    for (const key of FEATURE_REF_KEYS) {
      for (const ref of f.refs[key] ?? []) {
        if (ref === f.id) problems.push(`${FEATURES}/${f.file}: ${key} points at itself`);
        else if (!byId.has(ref)) problems.push(`${FEATURES}/${f.file}: ${key} → ${ref} does not exist`);
      }
    }
  }

  // supersedes / superseded-by must agree in both directions
  for (const f of features) {
    for (const id of f.refs['supersedes'] ?? []) {
      const other = byId.get(id);
      if (other && !(other.refs['superseded-by'] ?? []).includes(f.id)) {
        problems.push(
          `${FEATURES}/${other.file}: ${f.id} claims to supersede it — add ${f.id} to its "superseded-by" list`,
        );
      }
    }
    for (const id of f.refs['superseded-by'] ?? []) {
      const other = byId.get(id);
      if (other && !(other.refs['supersedes'] ?? []).includes(f.id)) {
        problems.push(
          `${FEATURES}/${other.file}: ${f.id} claims to be superseded by it — add ${f.id} to its "supersedes" list`,
        );
      }
    }
  }

  // --- authored links on todos: resolve every FEAT reference ---
  const todos = listAllTodos(nd).map((t) => readTodoLinks(t));
  const workByFeature = new Map<string, TodoLinks[]>();
  for (const t of todos) {
    for (const id of t.featureIds) {
      if (!byId.has(id)) {
        problems.push(`${t.todo.ref}: **Feature:** ${id} does not exist in ${FEATURES}/`);
        continue;
      }
      if (!workByFeature.has(id)) workByFeature.set(id, []);
      workByFeature.get(id)!.push(t);
    }
    if (t.hasRecord && !t.hasFeatureField && features.length > 0) {
      notes.push(`${t.todo.ref}: record declares no **Feature:** (link it, or state "none — <why>")`);
    }
  }

  // --- totest: the testing gate must never dangle in either direction ---
  const tasks = listTestTasks(nd);
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const todoByRef = new Map(todos.map((t) => [t.todo.ref, t]));

  for (const t of todos) {
    if (t.state !== 'needstest') continue;
    if (!t.testRef) {
      problems.push(
        `${t.todo.ref}: ${RECORD_NEEDSTEST} has no **Test:** ref — name the totest/ task it is waiting on`,
      );
    } else if (!taskById.has(t.testRef)) {
      // The task is not in the queue. When its rounds are in the archive, the gate waits on a round that
      // is over (a merge brought the gate in after the round was archived): say the way out.
      const last = listTestRounds(nd, t.testRef).at(-1);
      problems.push(
        `${t.todo.ref}: **Test:** ${t.testRef} does not exist in totest/` +
          (last ? ` — its last round (rev ${last.revision}) is in the archive: open a new one with \`novadev totest --round ${t.testRef}\` and list the todo in its "todos:"` : ''),
      );
    } else if (taskById.get(t.testRef)!.status === 'reviewed') {
      // The round is closed, and still in totest/ (on a task branch the sweep leaves it there). A gate on
      // it waits for a test nobody will run — and after the merge the default branch archives the round
      // from under the gate. Caught here, `sync --check` fails on the branch, before the merge.
      const task = taskById.get(t.testRef)!;
      problems.push(
        `${t.todo.ref}: **Test:** ${t.testRef} is a round that is closed already (reviewed, rev ${task.revision || 1}) — if this todo was tested in that round, close its gate (${RECORD_CONFIRMED}); ` +
          `if it is new work, open a new round with \`novadev totest --round ${t.testRef}\` and list the todo in its "todos:"`,
      );
    }
  }

  for (const task of tasks) {
    const where = `totest/${task.id}`;
    if (!existsSync(task.planPath)) {
      problems.push(`${where}: missing ${TEST_PLAN_FILE}`);
      continue;
    }
    for (const key of TEST_PLAN_REQUIRED_KEYS) {
      if (!task.fm[key]) problems.push(`${where}/${TEST_PLAN_FILE}: frontmatter missing "${key}"`);
    }
    if (task.fm.id && task.fm.id !== task.id) {
      problems.push(`${where}/${TEST_PLAN_FILE}: id "${task.fm.id}" does not match the folder name`);
    }
    if (task.status && !(TEST_STATUSES as readonly string[]).includes(task.status)) {
      problems.push(
        `${where}/${TEST_PLAN_FILE}: status "${task.status}" — one of: ${TEST_STATUSES.join(', ')}`,
      );
    }
    if (task.scenarios === 0) {
      problems.push(`${where}/${TEST_PLAN_FILE}: no "## Scenario" sections — nothing to test`);
    }
    for (const id of task.featureIds) {
      if (!byId.has(id)) problems.push(`${where}/${TEST_PLAN_FILE}: feature ${id} does not exist`);
    }

    // A living task can gate several todos at once; the two sides must list each other.
    for (const ref of task.todoRefs) {
      const owner = todoByRef.get(ref);
      if (!owner) {
        problems.push(`${where}/${TEST_PLAN_FILE}: todo "${ref}" does not exist`);
      } else if (task.status !== 'reviewed' && owner.state !== 'needstest') {
        problems.push(
          `${where}: awaiting-test and lists ${ref}, but that todo is "${owner.state}" — the gate and the task disagree`,
        );
      }
    }
    if (task.status !== 'reviewed') {
      for (const gated of todos) {
        if (gated.state === 'needstest' && gated.testRef === task.id && !task.todoRefs.includes(gated.todo.ref)) {
          problems.push(
            `${where}/${TEST_PLAN_FILE}: ${gated.todo.ref} is gated on this task but missing from "todos:"`,
          );
        }
      }
    }

    // One living task per feature — a second folder for the same feature is the
    // duplicate-plan mistake this model exists to prevent.
    for (const id of task.featureIds) {
      const twin = tasks.find((o) => o.id !== task.id && o.featureIds.includes(id));
      if (twin && task.id < twin.id) {
        problems.push(
          `totest/${task.id} and totest/${twin.id} both cover ${id} — keep ONE living task per feature and revise its plan`,
        );
      }
    }

    if (task.status !== 'reviewed') {
      const rev = task.revision ? ` rev ${task.revision},` : '';
      notes.push(
        task.hasResults
          ? `${where}:${rev} results are in (${task.results.join(', ')}) — its tester closes it (/novadev-test)`
          : `${where}:${rev} waiting on a tester (${task.scenarios} scenario(s)) — /novadev-test`,
      );
    }
  }

  // --- commits referenced by records must exist in the history of the repository they name ---
  // A bare hash is the project's own repository's; `irrippr@abc1234` is the sub-repo irrippr's
  // ("subrepos" in novadev.json, src/subrepos.ts).
  const subrepos = listSubrepos(root);
  problems.push(...subrepos.problems);
  notes.push(...subrepos.notes);
  const repoByName = new Map(subrepos.repos.map((repo) => [repo.name, repo]));
  // "commitsSince" (subrepos.ts): a record dated before the day this repository's history starts for the
  // project names commits that live in the place it moved from — it is not asked for them. A record's day
  // is its `**Date:**`, else its batch's.
  const since = parseCommitsSince(readManifest(nd)?.commitsSince);
  if (!since.ok) problems.push(`novadev.json: ${since.error}`);
  const dayOf = (t: TodoLinks) => /\d{4}-\d{2}-\d{2}/.exec(t.date)?.[0] ?? /^\d{4}-\d{2}-\d{2}/.exec(t.todo.batch)?.[0] ?? null;
  const asked = since.ok && since.value !== null ? todos.filter((t) => { const day = dayOf(t); return day === null || day >= since.value!; }) : todos;
  const owners = (text: string) => asked.filter((t) => t.commits.includes(text)).map((t) => t.todo.ref).join(', ');
  const allRefs = [...new Map(asked.flatMap((t) => t.refs).map((ref) => [ref.text, ref])).values()];
  const ownHashes = allRefs.filter((ref) => ref.repo === null).map((ref) => ref.hash);
  for (const bad of unknownCommits(root, ownHashes)) {
    const home = subrepos.repos.find((repo) => hasCommit(repo.path, bad, true) === true);
    notes.push(
      `commit ${bad} (${owners(bad)}) is not in this repository's history` +
        (home ? ` — it is in ${home.name}: write it as ${home.name}@${bad}` : ''),
    );
  }
  for (const ref of allRefs) {
    if (ref.repo === null) continue;
    const repo = repoByName.get(ref.repo);
    if (repo === undefined) {
      notes.push(`commit ${ref.text} (${owners(ref.text)}) names the repository "${ref.repo}", which is not a sub-repo — add its folder to "subrepos" in novadev.json, or correct the name`);
    } else if (hasCommit(repo.path, ref.hash, true) === false) {
      notes.push(`commit ${ref.text} (${owners(ref.text)}) is not in ${repo.name}'s history (${repo.rel})`);
    }
  }
  // A project that says it has no sub-repos (`"subrepos": []`) names folders there, in its own words.
  for (const t of subrepos.declaredNone ? [] : asked) {
    for (const name of t.repos) {
      if (!repoByName.has(name)) {
        notes.push(`${t.todo.ref}: **Repos:** names "${name}", which is not a sub-repo — add its folder to "subrepos" in novadev.json, or correct the name`);
      }
    }
  }

  // --- derived content: each feature's work.md and tests.md ---
  const rounds = listTestRounds(nd);
  for (const f of features) {
    const linked = (workByFeature.get(f.id) ?? []).sort((a, b) =>
      a.todo.ref.localeCompare(b.todo.ref),
    );
    const featureRounds = rounds.filter((r) => r.featureIds.includes(f.id));
    const openTasks = tasks.filter((t) => t.featureIds.includes(f.id));

    for (const derived of [
      renderDerivedFile(f.workPath, 'work', renderWork(linked, f), derivedHeader('work', f)),
      renderDerivedFile(f.testsPath, 'tests', renderTests(featureRounds, openTasks, f), derivedHeader('tests', f)),
    ]) {
      if (derived.fix) fixes.push(derived.fix);
      if (derived.problem) problems.push(derived.problem);
    }

    // `confirmed` is completed work that a human additionally verified — it counts.
    const done = (t: TodoLinks) => t.state === 'completed' || t.state === 'confirmed';
    if (f.status === 'shipped' && !linked.some(done)) {
      notes.push(`${FEATURES}/${f.file}: ${FEATURE_STATUS_KEY} "shipped" but no completed todo links to it`);
    }
    if (f.status === 'planned' && linked.some(done)) {
      notes.push(`${FEATURES}/${f.file}: ${FEATURE_STATUS_KEY} "planned" but completed work links to it — advance it`);
    }
    // Only the LATEST round's verdict matters here: a historical failed round that a later
    // round verified fixed is exactly the normal lifecycle, not a standing warning.
    const latestRound = featureRounds.reduce<(typeof featureRounds)[number] | undefined>(
      (best, r) =>
        best === undefined ||
        r.revision > best.revision ||
        (r.revision === best.revision && r.date > best.date)
          ? r
          : best,
      undefined,
    );
    if (f.status === 'shipped' && latestRound?.verdict === 'failed') {
      notes.push(
        `${FEATURES}/${f.file}: ${FEATURE_STATUS_KEY} "shipped" but its latest human test round recorded a failure`,
      );
    }
  }

  // An empty registry: building it is the agent's job — unless someone already said it is empty, by
  // writing its index by hand (knowledge.ts derives that index once the first feature exists).
  if (features.length === 0 && !existsSync(join(featuresDir(nd), 'index.md'))) {
    notes.push(`${FEATURES}/: registry MISSING — an agent must create it (skills/novadev-work.md (phase 9))`);
  }

  return { problems, notes, fixes };
}

function readTodoLinks(todo: TodoRef): TodoLinks {
  const featureIds: string[] = [];
  const refs: CommitRef[] = [];
  const repos: string[] = [];
  let hasFeatureField = false;
  let hasRecord = false;
  let date = '';
  let testRef = '';

  for (const file of listFiles(todo.dir)) {
    // The todo's lock (work.ts) is not a record: a waypoint may quote a `**Commits:**` line.
    if ((!file.endsWith('.md') && !file.endsWith('.txt')) || file === WORK_LOCK_FILE) continue;
    const text = readFileSync(join(todo.dir, file), 'utf8');
    const feature = readField(text, 'Feature');
    if (feature !== null) {
      hasFeatureField = true;
      featureIds.push(...featureIdsIn(feature));
    }
    const commitField = readField(text, 'Commits');
    if (commitField !== null) refs.push(...commitRefsIn(commitField));
    const repoField = readField(text, 'Repos');
    if (repoField !== null) repos.push(...repoNamesIn(repoField));
    if (file === RECORD_NEEDSTEST || file === RECORD_CONFIRMED) {
      testRef = readField(text, 'Test') ?? testRef;
    }
    if (file.startsWith('ai_')) {
      hasRecord = true;
      date = readField(text, 'Date') ?? date;
    }
  }

  return {
    todo,
    state: todoState(todo.dir),
    // What work.md shows: the files' account, without the merge (lib.ts, todoState) — so the derived
    // file is the same in every clone, shallow or not, on every branch.
    shown: todoState(todo.dir, { merged: false }),
    date,
    featureIds: [...new Set(featureIds)],
    commits: [...new Set(refs.map((ref) => ref.text))],
    refs: [...new Map(refs.map((ref) => [ref.text, ref])).values()],
    repos: [...new Set(repos)],
    hasFeatureField,
    hasRecord,
    testRef: testRef.trim(),
  };
}

/**
 * The frontmatter a derived history carries: it is a concept of the knowledge bundle, written by
 * `novadev sync` from the records — so its actor is sync's, with no time (it changes with the
 * records, not on a day of its own).
 */
function derivedHeader(block: 'work' | 'tests', f: Feature): string {
  const type = block === 'work' ? WORK_HISTORY_TYPE : TEST_HISTORY_TYPE;
  const title = `${f.id} — ${block === 'work' ? 'work history' : 'test history'}`;
  const description =
    block === 'work'
      ? `Every todo, record and commit that built ${f.id}${f.title ? ` (${f.title})` : ''}.`
      : `The human test rounds of ${f.id}${f.title ? ` (${f.title})` : ''}: the open one, and every completed round with its verdict.`;
  return [
    '---',
    `type: ${type}`,
    `title: ${yamlString(title)}`,
    `description: ${yamlString(description)}`,
    `generated: ${yamlFlowMap([['by', DERIVED_ACTOR]])}`,
    '---',
    '',
    '',
  ].join('\n');
}

/**
 * Rebuild one derived file, preserving anything a human wrote outside the block. Its frontmatter is
 * novadev's, and always the canonical one. Gives a Fix when the content changed (or the file does not
 * exist yet), and a problem when its markers are missing or broken — the file then stays as it is,
 * instead of silently going stale.
 */
function renderDerivedFile(path: string, block: string, body: string, header: string): { fix?: Fix; problem?: string } {
  const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
  const base = current ?? derivedScaffold(block);
  // The part after the LAST "features" folder: the project's own path may hold one too.
  const where = /[\\/]features[\\/]((?:(?![\\/]features[\\/]).)*)$/.exec(path)?.[1]?.replace(/\\/g, '/') ?? path;
  const written = writeBlock(base, block, body);
  if (written === null) {
    return {
      problem: `${FEATURES}/${where}: ${blockTrouble(base, block)} — repair the markers, or delete the file and \`novadev sync\` writes it again`,
    };
  }
  const split = splitFrontmatter(written);
  const rest = (split === null ? written : split.body).replace(/^(\r?\n)+/, '');
  // The header in the file's own line endings, like the block: a CRLF checkout never reads as stale.
  const next = (written.includes('\r\n') ? header.replace(/\n/g, '\r\n') : header) + rest;
  if (next === current) return {};
  return { fix: { path, label: `${FEATURES}/${where}: ${current === null ? 'missing' : 'out of date'}`, next } };
}

function derivedScaffold(block: string): string {
  const heading = block === 'work' ? 'Work' : 'Human test rounds';
  return `# ${heading}

<!-- DERIVED by \`novadev sync\` from the todo records and archived test rounds.
     Do not hand-edit inside the markers; anything outside them is preserved. -->

${blockBegin(block)}
${blockEnd(block)}
`;
}

function renderWork(linked: TodoLinks[], f: Feature): string {
  const featureId = f.id;
  const lines: string[] = [];
  lines.push(`The work that built [${featureId}${f.title ? ` — ${f.title.replace(/[\\[\]]/g, (c) => `\\${c}`)}` : ''}](feature.md).`, '');
  lines.push('## Todos');
  if (linked.length === 0) {
    lines.push('', '(nothing links to this feature yet)');
  } else {
    lines.push('');
    for (const t of linked) {
      const bits = [t.shown, t.date, t.todo.archived ? 'archived' : '', t.repos.length > 0 ? `repos: ${t.repos.join(', ')}` : ''].filter(Boolean);
      lines.push(`- \`${t.todo.ref}\` — ${bits.join(' · ')}`);
    }
  }

  const commits = linked.flatMap((t) => t.commits.map((c) => `- \`${c}\` — ${t.todo.ref}`));
  lines.push('', '## Commits', '');
  lines.push(commits.length === 0 ? '(no linked commits yet)' : commits.join('\n'));
  lines.push('', `_Linked by \`**Feature:** ${featureId}\` in each todo's record._`);
  return lines.join('\n');
}

function renderTests(rounds: TestRound[], open: TestTask[], f: Feature): string {
  const featureId = f.id;
  const lines: string[] = [];
  lines.push(`The human testing of [${featureId}${f.title ? ` — ${f.title.replace(/[\\[\]]/g, (c) => `\\${c}`)}` : ''}](feature.md).`, '');

  lines.push('## Open round');
  lines.push('');
  if (open.length === 0) {
    lines.push('(none — nothing is waiting on a human right now)');
  } else {
    for (const t of open) {
      const state = t.hasResults ? 'results in, ready for review' : 'awaiting the human';
      lines.push(
        `- \`totest/${t.id}\` — rev ${t.revision || 1}, ${t.scenarios} scenario(s), ${state}`,
      );
    }
  }

  lines.push('', '## Completed rounds', '');
  if (rounds.length === 0) {
    lines.push('(no human testing has been completed for this feature yet)');
  } else {
    for (const r of [...rounds].reverse()) {
      const bits = [r.verdict || 'verdict not recorded', r.date].filter(Boolean);
      lines.push(`- \`archive/${r.year}/totest/${r.taskId}/${r.round}\` — ${bits.join(' · ')}`);
      if (r.skipped > 0) lines.push(`  - skipped by the owner${r.skippedBy ? ` (${r.skippedBy})` : ''}: ${r.skipped} scenario(s) not tested by a human — see test-results/skipped.md`);
      if (r.todoRefs.length) lines.push(`  - gated: ${r.todoRefs.map((x) => `\`${x}\``).join(', ')}`);
      if (r.results.length) lines.push(`  - evidence: ${r.results.join(', ')}`);
    }
  }
  lines.push('', `_Rounds are matched to this feature by \`${featureId}\`._`);
  return lines.join('\n');
}

/** Hashes that git does not know about (rebased away, typo'd, or never pushed). */
function unknownCommits(root: string, hashes: string[]): string[] {
  if (hashes.length === 0 || !existsSync(join(root, '.git'))) return [];
  try {
    const out = execFileSync('git', ['cat-file', '--batch-check'], {
      cwd: root,
      input: hashes.join('\n') + '\n',
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const bad: string[] = [];
    out.split('\n').forEach((line, i) => {
      if (line.trim().endsWith('missing') && hashes[i]) bad.push(hashes[i]);
    });
    return bad;
  } catch {
    return [];
  }
}

export function links(args: string[]): void {
  const root = requireProjectRoot();
  const apply = args.includes('--fix');
  for (const a of args) {
    if (a !== '--fix') {
      console.error(`novadev: unknown option "${a}"\nusage: novadev links [--fix]`);
      process.exit(1);
    }
  }

  const audit = auditLinks(root);

  if (apply && audit.fixes.length > 0) {
    for (const fix of audit.fixes) {
      applyFix(fix);
      console.log(`  ✎ ${fix.label.split(':')[0]} — regenerated`);
    }
    console.log(`links: regenerated ${audit.fixes.length} file(s).`);
  }

  const stale = apply ? [] : audit.fixes;
  if (audit.problems.length === 0 && stale.length === 0 && audit.notes.length === 0) {
    console.log('links: graph is consistent.');
    return;
  }

  if (audit.problems.length > 0) {
    console.log(`PROBLEMS (${audit.problems.length}):`);
    for (const p of audit.problems) console.log(`  ✗ ${p}`);
  }
  if (stale.length > 0) {
    console.log(`STALE derived content (${stale.length}) — run \`novadev links --fix\`:`);
    for (const f of stale) console.log(`  ✗ ${f.label}`);
  }
  if (audit.notes.length > 0) {
    console.log(`notes (${audit.notes.length}):`);
    for (const n of audit.notes) console.log(`  · ${n}`);
  }
  if (audit.problems.length > 0 || stale.length > 0) process.exit(1);
}
