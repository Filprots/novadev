// `novadev sync` — the mechanical half of the novadev loop, in one call.
//
// Run the project's metrics hook (when one is set), regenerate derived content, sweep
// everything finished into the archive, validate, then print NEXT ACTIONS: exactly what
// the agent still has to do, what is waiting on a tester, and what on the human. The agent runs this after
// every round of work and acts on the list until it comes back clean — so nobody has to
// remember a sequence of commands.
//
// `--check` is the gate (a hook, CI): it writes nothing, and fails on problems, on any stale
// derived file — the metrics snapshot and the wiki budgets block included — on a metrics
// snapshot nobody can read, on a budget raise sync has not written into novadev.json yet, on a
// debt budget nothing can be checked against, and on known debt over its budget.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sweepDone } from './archive.ts';
import {
  RECORD_NEEDSTEST,
  addDays,
  applyFix,
  archiveGraceDays,
  batchCompletedOn,
  compareVersions,
  listDirs,
  readField,
  deployedVersion,
  featuresDir,
  listAllTodos,
  listFeatures,
  listFiles,
  listTestTasks,
  novadevDir,
  NOVADEV_VERSION,
  ROOT_DIR_NAME,
  readFrontmatter,
  requireProjectRoot,
  todoState,
  todayStamp,
} from './lib.ts';
import { type SourceChange, auditKnowledge } from './knowledge.ts';
import { auditLinks } from './links.ts';
import { displayCommand, refreshMetrics } from './metrics.ts';
import { auditMetrics } from './metrics-audit.ts';
import { auditPlacement } from './placement.ts';
import { afterMergeRefusal, cloneRulesCurrent, commitAfterMerge, hasMergeRules, mergeRulesOutdated, missingMergeDrivers, repairLogFile } from './merge-rules.ts';
import { merged, reviewIsPartial } from './review.ts';
import { auditTodoLinks, depName, linkReader } from './todo-links.ts';
import { auditNumbers, withoutDuplicateIds } from './numbers.ts';
import { addressedTodos, auditTodoRecipients, recipientUnknown } from './todo-recipient.ts';
import { auditLead } from './lead.ts';
import { auditClaimPolicy } from './claim-policy.ts';
import { auditWip } from './wip.ts';
import { auditOwners, waitingReviews } from './owners.ts';
import { auditTodoMeta, orderByPriority, priorityLabel, readTodoMeta, todoPriority } from './todo-meta.ts';
import { auditWork, lockHolding } from './work.ts';
import { askLines, testQueue, testerLine } from './test-queue.ts';

export async function sync(args: string[]): Promise<void> {
  const check = args.includes('--check');
  const afterMerge = args.includes('--after-merge');
  for (const a of args) {
    if (a !== '--check' && a !== '--after-merge') {
      console.error(`novadev: unknown option "${a}"\nusage: novadev sync [--check | --after-merge]`);
      process.exit(1);
    }
  }
  if (check && afterMerge) {
    console.error('novadev: --check writes nothing and --after-merge commits — use one of them');
    process.exit(1);
  }

  const root = requireProjectRoot();
  const nd = novadevDir(root);

  // A repo on an older layout must migrate before anything else is trustworthy.
  const deployed = deployedVersion(nd);
  if (deployed && compareVersions(deployed, NOVADEV_VERSION) < 0) {
    console.log(`sync: repo is at ${deployed}, installed novadev is ${NOVADEV_VERSION}.`);
    console.log('  Run `novadev migrate-repo` (then `novadev deploy`) before syncing.');
    process.exit(1);
  }

  // After a merge: the tree must hold the merge and nothing else in .novadev/, so the commit below
  // carries only what sync derives. Then the log a union merge left is repaired first.
  if (afterMerge) {
    const refusal = afterMergeRefusal(root);
    if (refusal !== null) {
      console.error(`novadev: sync --after-merge: ${refusal}`);
      process.exit(1);
    }
    if (repairLogFile(nd)) console.log('after merge: the knowledge log has one section per day again, newest first');
  }

  // 0. Metrics: run the project's command, compare, apply budget raises. A missing or failing
  // command is a warning, never a failure. The new snapshot is derived content, written below.
  const metrics = await refreshMetrics(root, {
    check,
    onRun: (command) => console.log(`metrics: running \`${displayCommand(command)}\` …`),
  });
  if (metrics.headline !== null) {
    console.log(metrics.headline);
    for (const line of metrics.lines) console.log(`  ${line}`);
  }
  // Judged against what the files hold once this sync is done — the fresh snapshot, the budget
  // as novadev.json keeps it — so `--check` judges the wiki budgets block the way sync writes it.
  const metricsAudit = auditMetrics(root, metrics.view);
  // A record whose commits changed a hub must say where its new units went. Judged on the tree as
  // it is now, before anything is archived — the tree `--check` judges — with the hub paths of the
  // snapshot this sync stores: a record is never archived out of sight before its problem is shown.
  const placement = auditPlacement(root, metrics.view.snapshot);

  // 1. Derived content: the features' histories, the metrics snapshot and budgets block, and the
  // knowledge bundle's indexes (with each feature's derived lifecycle).
  const before = auditLinks(root);
  // Git is asked once per `repo:` source in this run: nothing below commits, so both audits share the answers.
  const sourceDays = new Map<string, SourceChange | null>();
  const mergeChecks = new Map<string, boolean>();
  const knowledgeBefore = auditKnowledge(root, nd, { sourceDays, mergeChecks });
  const fixes = [...before.fixes, ...metrics.fixes, ...metricsAudit.fixes, ...knowledgeBefore.fixes];
  if (!check && fixes.length > 0) {
    for (const fix of fixes) applyFix(fix);
    console.log(`derived: regenerated ${fixes.length} file(s)`);
  } else if (check && fixes.length > 0) {
    // Name each one: a hook or CI log is often all anyone sees of this run.
    console.log(`derived: ${fixes.length} file(s) are stale — \`novadev sync\` writes them:`);
    for (const fix of fixes) console.log(`  ✗ ${fix.label}`);
  }

  // 2. Archive whatever is finished — on the default branch only (src/branch.ts). On a task branch
  // the default branch does the moves after the merge; here they are only listed.
  if (!check) {
    const { moved, held, place } = sweepDone(root);
    if (moved.length > 0) {
      console.log(`archived: ${moved.length} item(s)`);
      for (const m of moved) console.log(`  ${m}`);
    }
    if (held.length > 0) {
      console.log(`not archived here — ${place.why}; ${place.defaultBranch} archives ${held.length} item(s) after the merge:`);
      for (const m of held) console.log(`  ${m}`);
    }
  }

  // 3. Validate what is left. In `--check` nothing was written, so the knowledge is judged as it is.
  const audit = auditLinks(root);
  const knowledge = check ? knowledgeBefore : auditKnowledge(root, nd, { sourceDays, mergeChecks });
  // The batches in work: who holds each lock, and whether they are still there.
  const inWork = auditWork(nd);
  // The todos' own settings (todo.json: priority, "do after" links): a file novadev cannot read.
  // … and a link to a todo nobody has, or todos that wait for each other (todo-links.ts).
  // … who may decide them besides a person ("lead"), and who owns and reviews what ("owners").
  const todoMeta = { problems: [...auditTodoMeta(nd).problems, ...auditLead(nd).problems, ...auditClaimPolicy(nd).problems, ...auditWip(nd).problems, ...auditOwners(nd).problems] };
  const todoLinks = auditTodoLinks(nd);
  // … and who a todo is addressed to ("recipients", todo-recipient.ts): a setting novadev cannot read, a
  // todo for a name the project does not list.
  const recipients = auditTodoRecipients(nd);
  // … and a number held twice (numbers.ts): two todos of one batch, or a feature id, a batch name or a todo
  // number of this branch that the default branch, or a sibling worktree, gave to something else.
  const numbers = auditNumbers(root);
  const problems = [...inWork.problems, ...withoutDuplicateIds(audit.problems, numbers.featureIds), ...todoMeta.problems, ...recipients.problems, ...numbers.problems, ...todoLinks.problems, ...metricsAudit.problems, ...placement.problems, ...knowledge.problems];
  if (problems.length > 0) {
    console.log(`\nPROBLEMS (${problems.length}):`);
    for (const p of problems) console.log(`  ✗ ${p}`);
  }

  if (inWork.lines.length > 0) {
    console.log(`\nin work (${inWork.lines.length}):`);
    for (const line of inWork.lines) console.log(`  ${line}`);
  }

  // Finished batches inside the grace window stay put on purpose — say so, or their
  // presence in todos/ reads as unfinished work.
  const grace = archiveGraceDays(nd);
  const holding = listDirs(join(nd, 'todos'))
    .map((b) => ({ b, on: batchCompletedOn(join(nd, 'todos', b)) }))
    .filter((x) => x.on !== null);
  if (holding.length > 0) {
    // The number is the setting — how long a finished batch stays — not what is left of it: each line has its own date.
    console.log(`\ncomplete, held in todos/ for ${grace} day(s) after it is done, so recent work stays visible:`);
    const today = todayStamp();
    for (const h of holding) {
      const due = addDays(h.on!, grace);
      // Past its date and still here: nothing was archived in this run (`--check`, or a branch that is not the default branch).
      console.log(`  ✓ ${h.b} — done ${h.on}, ${due > today ? `archives ${due}` : `held until ${due}: the next \`novadev sync\` on the default branch archives it`}`);
    }
  }

  // 4. What still needs doing, split by who has to do it. An abandoned lock comes first: a session
  // died mid-work, and its last waypoint is where this one should pick up. A paused batch waits on
  // the human — they stopped it, they say when it goes on.
  const agent = [...inWork.actions, ...knowledge.actions, ...agentActions(root, nd, audit.notes), ...todoLinks.actions, ...recipients.actions, ...numbers.actions, ...metrics.actions, ...placement.actions];
  const human = [...inWork.waiting, ...humanActions(nd)];
  // Open test rounds are a tester's (an agent that did not build the work: /novadev-test) — never the
  // builder's NEXT ACTION, and never the human's unless the tester escalated (humanActions).
  const testing = testQueue(nd).map(testerLine).filter((line): line is string => line !== null);
  const gated = reviewWaiting(root, nd);
  // The todos that name a recipient are that recipient's work, not whoever runs this sync — except the
  // ones a lock in this worktree holds: whoever works them here finds them in NEXT ACTIONS.
  const addressed = addressedTodos(nd).filter((todo) => !heldHere(nd, todo.ref));

  if (agent.length > 0) {
    console.log(`\nNEXT ACTIONS — you (${agent.length}):`);
    for (const a of agent) console.log(`  → ${a}`);
  }
  if (human.length > 0) {
    console.log(`\nWAITING ON THE HUMAN (${human.length}):`);
    for (const h of human) console.log(`  ⧗ ${h}`);
  }
  if (testing.length > 0) {
    console.log(`\nWAITING ON A TESTER — an agent that did not build it runs \`/novadev-test\` (${testing.length}):`);
    for (const t of testing) console.log(`  ◎ ${t}`);
  }
  if (gated.length > 0) {
    console.log(`\nWAITING ON REVIEW OR MERGE (${gated.length}):`);
    for (const g of gated) console.log(`  ◇ ${g}`);
  }
  if (addressed.length > 0) {
    console.log(`\nADDRESSED TO A RECIPIENT — theirs to do, yours only if you are the recipient (${addressed.length}):`);
    for (const a of addressed) console.log(`  ✉ ${a.line}`);
  }

  if (agent.length === 0 && problems.length === 0) {
    const left = [testing.length > 0 ? 'a tester\'s to do' : '', human.length > 0 ? 'the human\'s to do' : '', addressed.length > 0 ? 'addressed to its recipient' : ''].filter(Boolean);
    console.log(
      human.length > 0 && addressed.length === 0 && testing.length === 0
        ? '\nsync: clean — everything left is the human\'s to do.'
        : left.length > 0
          ? `\nsync: clean — everything left is ${left.join(', or ')}.`
          : '\nsync: clean. ✓',
    );
  }
  // After a merge, what this run changed in .novadev/ is committed — problems or not: the derived
  // files are right either way, and the problems are listed above for the person to settle.
  if (afterMerge) {
    const made = commitAfterMerge(root);
    if (made.error !== null) {
      console.log(`\nafter merge: ✗ the commit failed — ${made.error}. The regenerated files are left in the tree.`);
      process.exit(1);
    }
    console.log(
      made.committed
        ? `\nafter merge: committed ${made.files.length} file(s) of ${ROOT_DIR_NAME}/ as ${made.hash}`
        : '\nafter merge: nothing in .novadev/ needed regenerating — no commit',
    );
  }

  // `--check` is the gate: a stale derived file, an unreadable snapshot, a raise sync has not
  // written yet, a budget nothing can be checked against, or a debt budget that is exceeded (and
  // not raised in a record) fails it. Plain `sync` writes the files and lists the rest as NEXT
  // ACTIONS instead, like any other unfinished work.
  if (check) {
    const reasons = [
      problems.length > 0 ? `${problems.length} problem(s)` : '',
      fixes.length > 0 ? `${fixes.length} stale derived file(s)` : '',
      ...metrics.failures,
      metrics.overBudget ? 'known debt is over the budget' : '',
    ].filter(Boolean);
    if (reasons.length > 0) {
      console.log(`\nsync --check: ✗ ${reasons.join('; ')}`);
      process.exit(1);
    }
  } else if (problems.length > 0) {
    process.exit(1);
  }
}

/** Does a lock in this worktree hold the todo (its own, or the batch's)? */
function heldHere(nd: string, ref: string): boolean {
  const [batch, todo] = ref.split('/');
  return batch !== undefined && todo !== undefined && lockHolding(nd, batch, todo) !== null;
}

/** Work only an agent can do — the loop keeps running until this list is empty. */
function agentActions(root: string, nd: string, notes: string[]): string[] {
  const out: string[] = [];

  // The merge rules are written, but this clone does not define their drivers (or defines an older
  // command): a merge would fall back to a text merge and conflict on every derived file and on
  // every concept both sides recorded. Or the rules are an older novadev's.
  const missing = hasMergeRules(root) ? (missingMergeDrivers(root) ?? []) : [];
  if (mergeRulesOutdated(root)) {
    out.push(
      'the merge rules in .gitattributes are an older novadev\'s — run `novadev deploy` here (it rewrites only its own block and defines the merge drivers in the git config every worktree shares), then commit .gitattributes',
    );
  } else if (missing.length > 0) {
    out.push(
      `this clone does not define the merge driver${missing.length > 1 ? 's' : ''} ${missing.map((name) => `"${name}"`).join(' and ')} that .gitattributes names — run \`novadev deploy\` here (it sets ${missing.length > 1 ? 'them' : 'it'} in the git config every worktree shares)`,
    );
  } else if (hasMergeRules(root) && cloneRulesCurrent(root) === false) {
    out.push(
      'this clone\'s info/attributes lacks novadev\'s merge rules, so a branch made before a rule came merges without it — run `novadev deploy` here (it writes them where every worktree reads them)',
    );
  }

  // (A missing wiki is the knowledge audit's first action.)
  if (!existsSync(join(featuresDir(nd), 'index.md')) && listFeatures(nd).length === 0) {
    out.push(
      'features registry is MISSING — reverse-engineer it (loop phase 9, "Building the registry")',
    );
  }

  // (Open test rounds are a tester's — WAITING ON A TESTER, test-queue.ts — not the builder's.)

  // The open todos, the highest priority first (todo-meta.ts), then in filing order; a priority other
  // than normal is named, so the list says what to take first.
  const open = orderByPriority(listAllTodos(nd).filter((todo) => !todo.archived), (todo) => todoPriority(todo.dir));
  const links = linkReader(nd);
  for (const todo of open) {
    // A todo that names a recipient is listed apart (ADDRESSED TO A RECIPIENT): it is theirs. One that is
    // in work in this worktree is this session's all the same: its round is not over while it is open.
    const recipient = readTodoMeta(todo.dir).recipient;
    if (recipient !== null && !heldHere(nd, todo.ref)) continue;
    const state = todoState(todo.dir);
    const name = `${todo.ref}${priorityLabel(todoPriority(todo.dir))}${recipient !== null ? ` (for ${recipient}, in work here)` : ''}`;
    // Its todo.json cannot be read and names a recipient: whose it is cannot be told, so it is nobody's to start.
    if (recipient === null && recipientUnknown(todo.dir) !== null) {
      if (state === 'open' || state === 'progress' || state === 'changes') out.push(`${name}: its todo.json cannot be read and names a recipient — whose the todo is cannot be told. Fix the file first (PROBLEMS, above); do not start it`);
      continue;
    }
    // A todo that waits for others ("do after" links, todo-links.ts) is not to be started yet: say what for.
    const waits = state === 'open' ? links(todo.dir, state).waitsFor : [];
    // … and whose those are, when they are addressed: then it is not this session's to do first.
    const theirs = waits.map((dep) => readTodoMeta(join(nd, 'todos', dep.ref)).recipient);
    const first = theirs.length > 0 && theirs.every((r) => r !== null) ? (waits.length === 1 ? 'its recipient does that first' : 'their recipients do those first') : `do ${waits.length === 1 ? 'that' : 'those'} first`;
    if (state === 'open' && waits.length > 0) out.push(`${name} has no record yet — it waits for ${waits.map((dep, i) => `${depName(dep.ref, todo.batch)} (${dep.state}${theirs[i] !== null ? `, for ${theirs[i]}` : ''})`).join(', ')}: ${first}`);
    else if (state === 'open') out.push(`${name} has no record yet — do the work, then record it`);
    if (state === 'progress') out.push(`${name} is mid-flight — finish it or update ai_progress.md`);
    if (state === 'changes') out.push(`${name}: its review asked for CHANGES (ai_review.md) — make them, update ai_completed.md, then ask for a new review`);
  }

  // Anything the link audit found that a person has to decide.
  for (const note of notes) {
    if (note.includes('declares no **Feature:**')) {
      out.push(`${note.split(':')[0]} — link its record to a feature, or state "none — <why>"`);
    }
    if (note.includes('status "shipped"') || note.includes('status "planned"')) {
      out.push(`${note} (loop phase 7)`);
    }
    if (/^commit \S+ \(/.test(note)) out.push(note);
    if (note.includes('**Repos:** names') || note.startsWith('novadev.json: "subrepos"')) out.push(note);
  }

  const postponed = listFiles(join(nd, 'postponed')).filter(
    (f) => f.endsWith('.md') && f !== 'README.md',
  );
  for (const file of postponed) {
    const fm = readFrontmatter(join(nd, 'postponed', file)) ?? {};
    if (fm['do-when']) {
      out.push(`postponed/${file}: check its trigger — "${fm['do-when']}"`);
    }
  }

  return out;
}

/**
 * Finished todos that team mode holds (review.ts): no APPROVE yet — the reviewer's turn — or approved
 * but not merged — the lead's. Neither is the builder's to do, so they are not NEXT ACTIONS.
 */
function reviewWaiting(root: string, nd: string): string[] {
  const out: string[] = [];
  for (const todo of listAllTodos(nd)) {
    if (todo.archived) continue;
    const state = todoState(todo.dir);
    if (state === 'review') {
      // An approval some reviewers gave, not yet all the area owners ask for (owners.ts).
      const missing = reviewIsPartial(todo.dir) ? waitingReviews(nd, todo.dir) : [];
      out.push(
        missing.length > 0
          ? `${todo.ref} — finished; reviewed in part — still needed: ${missing.map((m) => `${m.rule} (one of ${m.reviewers.join(', ')})`).join('; ')} (\`novadev todo review\`)`
          : `${todo.ref} — finished; waiting for a review (\`novadev todo review\` writes the verdict)`,
      );
    }
    if (state === 'unmerged') out.push(`${todo.ref} — approved; waiting for the merge (${merged(root, todo.dir).why ?? 'not on the default branch yet'})`);
  }
  return out;
}

/**
 * Work only the human can do — never something the agent should pre-empt. In testing that is only
 * what the tester escalated: the scenarios it could not run itself (test-results/needs-human.md).
 */
function humanActions(nd: string): string[] {
  const out: string[] = [];
  for (const state of testQueue(nd)) out.push(...askLines(state));
  // A gate whose task does not exist is a broken hand-off, not something to wait on.
  const taskIds = new Set(listTestTasks(nd).map((t) => t.id));
  const orphaned = listAllTodos(nd).filter(
    (t) =>
      !t.archived &&
      existsSync(join(t.dir, RECORD_NEEDSTEST)) &&
      !taskIds.has(readField(readFileSync(join(t.dir, RECORD_NEEDSTEST), 'utf8'), 'Test') ?? ''),
  );
  for (const t of orphaned) {
    out.push(
      `${t.ref} is gated on testing but its **Test:** task is missing from totest/ — see \`novadev links\``,
    );
  }
  return out;
}
