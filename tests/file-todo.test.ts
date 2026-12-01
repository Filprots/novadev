// `novadev file-todo` and the batch a filing lands in (file-todo.ts, todo-filing.ts): the newest batch a
// conversation filed today is reused while nobody started work in it; `--new-batch` — or `"batch": "new"`
// beside `parts` — files into a fresh batch instead, and the next filing without it lands there; one filing
// takes at most MAX_PARTS parts, and the refusal says how to file the rest.
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayStamp } from '../src/lib.ts';
import { CHAT_MARKER, MAX_PARTS } from '../src/todo-filing.ts';
import { completed, exists, project, run, todo, write } from './helpers.ts';

const TODAY = todayStamp();
const USAGE = 'usage: novadev file-todo plan [--new-batch]\n       novadev file-todo file <payload.json> [--new-batch]';

function json(result: { stdout: string }): Record<string, any> {
  return JSON.parse(result.stdout);
}

function payload(root: string, name: string, value: unknown): string {
  write(root, name, JSON.stringify(value));
  return name;
}

const part = (slug: string) => ({ slug, title: `Do ${slug}`, request: `Please do ${slug}.` });

/** File `slugs` as one filing; the refs it answers. */
function file(root: string, slugs: string[], ...options: string[]): string[] {
  const result = run(root, 'file-todo', 'file', payload(root, 'filing.json', { parts: slugs.map(part) }), ...options);
  expect(result.code).toBe(0);
  return (json(result).filed as { ref: string }[]).map((filed) => filed.ref);
}

/** What is in todos/, batches and todo folders alike: `2026-12-01_1/01-one`. */
function filed(root: string): string[] {
  const todos = join(root, '.novadev', 'todos');
  if (!existsSync(todos)) return [];
  return readdirSync(todos)
    .sort()
    .flatMap((batch) => readdirSync(join(todos, batch), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => `${batch}/${entry.name}`).sort());
}

describe('a new batch on request', () => {
  test('with a reusable batch present, `plan --new-batch` answers the next batch, and writes nothing', () => {
    const root = project();
    expect(file(root, ['driver-fix'])).toEqual([`${TODAY}_1/01-driver-fix`]);
    expect(json(run(root, 'file-todo', 'plan'))).toEqual({ batch: `${TODAY}_1`, reused: true, nextNumber: 2 });

    const plan = run(root, 'file-todo', 'plan', '--new-batch');
    expect(plan.code).toBe(0);
    expect(json(plan)).toEqual({ batch: `${TODAY}_2`, reused: false, nextNumber: 1 });
    expect(filed(root)).toEqual([`${TODAY}_1/01-driver-fix`]);
    // … and asking did not change what a plain plan answers.
    expect(json(run(root, 'file-todo', 'plan'))).toEqual({ batch: `${TODAY}_1`, reused: true, nextNumber: 2 });
  });

  test('`file --new-batch` creates that batch, and the next filing without the option lands in it', () => {
    const root = project();
    file(root, ['driver-fix']);
    expect(file(root, ['connector-stage-1', 'connector-stage-2'], '--new-batch')).toEqual([`${TODAY}_2/01-connector-stage-1`, `${TODAY}_2/02-connector-stage-2`]);
    // The new batch is a conversation's batch like any other: it carries the marker, so it can be reused.
    expect(exists(root, `.novadev/todos/${TODAY}_2/${CHAT_MARKER}`)).toBe(true);

    expect(file(root, ['connector-stage-3'])).toEqual([`${TODAY}_2/03-connector-stage-3`]);
    expect(json(run(root, 'file-todo', 'plan'))).toEqual({ batch: `${TODAY}_2`, reused: true, nextNumber: 4 });
    // The batch that was kept apart holds what it held.
    expect(filed(root)).toEqual([`${TODAY}_1/01-driver-fix`, `${TODAY}_2/01-connector-stage-1`, `${TODAY}_2/02-connector-stage-2`, `${TODAY}_2/03-connector-stage-3`]);
  });

  test('the option may stand before the payload', () => {
    const root = project();
    file(root, ['driver-fix']);
    const result = run(root, 'file-todo', 'file', '--new-batch', payload(root, 'filing.json', { parts: [part('apart')] }));
    expect(json(result).filed[0].ref).toBe(`${TODAY}_2/01-apart`);
  });

  test('`"batch": "new"` beside `parts` does what the option does', () => {
    const root = project();
    file(root, ['driver-fix']);
    const result = run(root, 'file-todo', 'file', payload(root, 'filing.json', { batch: 'new', parts: [part('apart')] }));
    expect(result.code).toBe(0);
    expect(json(result).filed[0].ref).toBe(`${TODAY}_2/01-apart`);
    // `"batch": null` is a payload that names no batch: the filing lands where a plain one does.
    const plain = run(root, 'file-todo', 'file', payload(root, 'filing.json', { batch: null, parts: [part('together')] }));
    expect(json(plain).filed[0].ref).toBe(`${TODAY}_2/02-together`);
  });

  test('a `batch` that is not "new" is refused, and nothing is filed', () => {
    const root = project();
    file(root, ['driver-fix']);
    const named = run(root, 'file-todo', 'file', payload(root, 'filing.json', { batch: `${TODAY}_1`, parts: [part('apart')] }));
    expect(named.code).toBe(1);
    expect(json(named)).toEqual({
      error: `The payload's 'batch' must be "new" (file into a fresh batch) — not "${TODAY}_1". Leave it out and novadev chooses the batch: \`novadev file-todo plan\` says which.`,
    });
    const flag = run(root, 'file-todo', 'file', payload(root, 'filing.json', { batch: true, parts: [part('apart')] }));
    expect(flag.code).toBe(1);
    expect(json(flag).error).toStartWith(`The payload's 'batch' must be "new" (file into a fresh batch) — not true.`);
    expect(filed(root)).toEqual([`${TODAY}_1/01-driver-fix`]);
  });

  test('an option the command does not know is refused by name, and nothing is filed', () => {
    const root = project();
    file(root, ['driver-fix']);
    const plan = run(root, 'file-todo', 'plan', '--newbatch');
    expect(plan.code).toBe(1);
    expect(json(plan)).toEqual({ error: `Unknown option "--newbatch".\n${USAGE}` });
    // The mistyped option must not file into the batch the caller wanted to keep apart.
    const mistyped = run(root, 'file-todo', 'file', payload(root, 'filing.json', { parts: [part('apart')] }), '--new_batch');
    expect(mistyped.code).toBe(1);
    expect(json(mistyped)).toEqual({ error: `Unknown option "--new_batch".\n${USAGE}` });
    expect(filed(root)).toEqual([`${TODAY}_1/01-driver-fix`]);
  });

  test('the new batch takes the number after the highest batch of the day, the archive included', () => {
    const root = project();
    const year = TODAY.slice(0, 4);
    write(root, `.novadev/archive/${year}/todos/${TODAY}_4/01-done/ai_completed.md`, completed('01-done'));
    file(root, ['driver-fix']); // nothing to reuse yet: the first filing of the day opens _5
    expect(filed(root)).toEqual([`${TODAY}_5/01-driver-fix`]);
    expect(json(run(root, 'file-todo', 'plan', '--new-batch'))).toEqual({ batch: `${TODAY}_6`, reused: false, nextNumber: 1 });
    expect(file(root, ['apart'], '--new-batch')).toEqual([`${TODAY}_6/01-apart`]);
  });

  test('with nothing to reuse, the option changes nothing', () => {
    const root = project();
    expect(json(run(root, 'file-todo', 'plan', '--new-batch'))).toEqual(json(run(root, 'file-todo', 'plan')));
    // A batch a person wrote is never filed into, with or without the option.
    todo(root, `${TODAY}_1/01-by-hand`);
    expect(json(run(root, 'file-todo', 'plan'))).toEqual({ batch: `${TODAY}_2`, reused: false, nextNumber: 1 });
    expect(json(run(root, 'file-todo', 'plan', '--new-batch'))).toEqual({ batch: `${TODAY}_2`, reused: false, nextNumber: 1 });
  });
});

describe('the limit of one filing', () => {
  const nine = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];

  test('the limit is 8, as the playbook says', () => {
    expect(MAX_PARTS).toBe(8);
  });

  test('a filing over the limit is refused with what to do about the rest, and nothing is filed', () => {
    const root = project();
    const refused = run(root, 'file-todo', 'file', payload(root, 'filing.json', { parts: nine.map(part) }));
    expect(refused.code).toBe(1);
    expect(json(refused)).toEqual({
      error: 'At most 8 todos in one filing — this one has 9. Nothing was filed. File the first 8, then the rest in a second call: it lands in the same batch.',
    });
    expect(filed(root)).toEqual([]);
  });

  test('over the limit with a new batch asked for: the refusal says to ask for it in the first call only', () => {
    const root = project();
    file(root, ['driver-fix']);
    const refused = run(root, 'file-todo', 'file', payload(root, 'filing.json', { parts: nine.map(part) }), '--new-batch');
    expect(refused.code).toBe(1);
    expect(json(refused)).toEqual({
      error:
        'At most 8 todos in one filing — this one has 9. Nothing was filed. File the first 8, then the rest in a second call that does not ask for a new batch (no `--new-batch`, no "batch" in its payload): it lands in the batch the first call made.',
    });
    expect(filed(root)).toEqual([`${TODAY}_1/01-driver-fix`]);

    // Doing what it says files all nine into one batch, apart from the batch that was there.
    expect(file(root, nine.slice(0, 8), '--new-batch')).toEqual(nine.slice(0, 8).map((slug, index) => `${TODAY}_2/0${index + 1}-${slug}`));
    expect(file(root, nine.slice(8))).toEqual([`${TODAY}_2/09-s9`]);
    expect(filed(root).filter((ref) => ref.startsWith(`${TODAY}_1/`))).toEqual([`${TODAY}_1/01-driver-fix`]);
  });
});
