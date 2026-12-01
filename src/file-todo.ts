// `novadev file-todo` — the command half of /novadev-file-a-todo.
//
//   novadev file-todo plan [--new-batch]             which batch the todos would land in, and the next number
//   novadev file-todo file <payload> [--new-batch]   create the folders, write the briefs, copy the files in
//
// `--new-batch` (or `"batch": "new"` beside `parts`) files into a fresh batch even when the newest batch a
// conversation filed could be reused: for todos that are a piece of work of their own, which must not share
// a batch with what is already there ("run batch X" would start both together). The next filing without it
// lands in that new batch, so a filing of more than 8 parts asks for the new batch in its first call only.
//
// The payload is a JSON FILE — `{ "parts": [ { slug, title, request, context?, attachments?, priority?, after?, recipient? } ], "by"?, "batch"? }`
// — because a request is multi-line prose written by a person, and quoting that through a shell is
// how it gets mangled. `attachments` are absolute paths to files already on disk. `priority` is
// urgent | high | normal | later, named only when the person signalled one (it goes into the todo's
// todo.json, todo-meta.ts); `after` lists the todos the part waits for — refs, or the slug of another part
// of the same payload (todo-links.ts); `recipient` is who the part is addressed to, when it is for somebody
// in particular (a team like `hq`, or one actor — recipients.ts; `plan` answers the project's own list
// when it names one) — a `recipient` beside `parts` addresses every part that names none; `by` is who asked
// (`human:<id>`, `human` for git's user.name, or an agent's actor).
//
// Both commands answer in JSON on stdout, and errors as `{ "error": … }` with a non-zero exit, so
// the agent driving them can read the outcome instead of guessing from prose.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { novadevDir, requireProjectRoot, todayStamp } from './lib.ts';
import { RECIPIENT_FORMAT, parseRecipient, readRecipients } from './recipients.ts';
import { NEW_BATCH, fileTodos, parseParts, planBatch } from './todo-filing.ts';
import { resolveActor } from './todo-meta.ts';

const USAGE = 'usage: novadev file-todo plan [--new-batch]\n       novadev file-todo file <payload.json> [--new-batch]';
const NEW_BATCH_OPTION = '--new-batch';

export function fileTodo(args: string[]): void {
  const [command, ...rest] = args;
  const nd = novadevDir(requireProjectRoot());
  try {
    if (command === 'plan') {
      const { newBatch } = readOptions(rest);
      // The recipients the project names, with what belongs to each: whoever files sees who can be addressed.
      const { known } = readRecipients(nd);
      console.log(JSON.stringify({ ...planBatch(nd, todayStamp(), newBatch), ...(known !== null ? { recipients: Object.fromEntries(known.map((k) => [k.name, k.about])) } : {}) }, null, 2));
      return;
    }
    if (command === 'file') {
      const options = readOptions(rest);
      const argument = options.positional[0];
      if (argument === undefined) throw new Error(USAGE);
      const path = isAbsolute(argument) ? argument : resolve(process.cwd(), argument);
      if (!existsSync(path)) throw new Error(`No payload file at ${path}.`);
      const payload = JSON.parse(readFileSync(path, 'utf8')) as { parts?: unknown; by?: unknown; recipient?: unknown; batch?: unknown };
      // `"batch": "new"` says what `--new-batch` says. Any other value is refused rather than ignored: whoever
      // wrote a batch's name there believes the todos go into that batch, and they would land somewhere else.
      if (payload.batch !== undefined && payload.batch !== null && payload.batch !== NEW_BATCH) {
        throw new Error(`The payload's 'batch' must be "${NEW_BATCH}" (file into a fresh batch) — not ${JSON.stringify(payload.batch)}. Leave it out and novadev chooses the batch: \`novadev file-todo plan\` says which.`);
      }
      const newBatch = options.newBatch || payload.batch === NEW_BATCH;
      let parts = parseParts(payload.parts);
      // A recipient beside `parts` is for every part that names none: left unread, the whole filing would
      // be anyone's while whoever wrote it believes it is addressed.
      if (payload.recipient !== undefined && payload.recipient !== null) {
        const forAll = parseRecipient(payload.recipient);
        if (forAll === null) throw new Error(`The payload's 'recipient' must be ${RECIPIENT_FORMAT} — not "${String(payload.recipient)}". Leave it out for todos that are anyone's.`);
        parts = parts.map((part) => (part.recipient === undefined ? { ...part, recipient: forAll } : part));
      }
      // Who asked, when the payload says: checked before anything is written.
      const by = payload.by === undefined || payload.by === null ? null : resolveActor(dirname(nd), payload.by, { personOnly: false, what: 'asked for these todos' });
      // Say plainly which attachments will not travel, rather than filing a brief that promises a
      // file the folder does not have.
      const missing = parts.flatMap((part) => (part.attachments ?? []).filter((p) => !existsSync(p)));
      const filed = fileTodos(nd, parts, { by, newBatch });
      console.log(
        JSON.stringify(
          { filed, ...(missing.length > 0 ? { missingAttachments: missing } : {}) },
          null,
          2,
        ),
      );
      return;
    }
    console.error(USAGE);
    process.exit(2);
  } catch (error) {
    console.log(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }, null, 2),
    );
    process.exit(1);
  }
}

/**
 * The options after the subcommand. An option this command does not know is refused by name: a mistyped
 * `--newbatch` that was passed over in silence would file into the batch the caller wanted to keep apart.
 */
function readOptions(args: readonly string[]): { positional: string[]; newBatch: boolean } {
  const out = { positional: [] as string[], newBatch: false };
  for (const arg of args) {
    if (arg === NEW_BATCH_OPTION) out.newBatch = true;
    else if (arg.startsWith('--')) throw new Error(`Unknown option "${arg}".\n${USAGE}`);
    else out.positional.push(arg);
  }
  return out;
}
