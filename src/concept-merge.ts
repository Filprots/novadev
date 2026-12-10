// The merge driver for knowledge concepts: two branches that both recorded a change to one concept.
//
// `novadev knowledge log` stamps a concept when it records a change: `generated: { by, at }`, the
// `verified` list (one event per actor) and `stale_after`. Two branches that both recorded a change
// to one page — each in its own part of the body — therefore always change the same header lines,
// and git's text merge stops on them although the bodies merge by themselves. Each such stop cost a
// review round in a project with parallel builders.
//
// The driver (`merge.novadev-concept.driver`, defined by `novadev deploy`; the `.gitattributes` rule
// sends every `.novadev/knowledge/**/*.md` to it, and the later rules keep the log's union and the
// derived files' driver) settles ONLY those stamps, and only where both sides changed one:
//
//   generated     the event with the later `at`
//   verified      every actor's newest event, from both sides
//   stale_after   the later date; removed only when the side that removed it deprecated the concept
//
// A stamp only one side changed, and everything else in the file, is left to git's own three-way
// text merge (`git merge-file`), so a real conflict in the body or the rest of the header still
// stops the merge, with the usual markers, for a person. A stamp the driver cannot read (not the
// format `novadev knowledge log` writes) is left to the text merge too. The log keeps both sides'
// entries (its union rule), so every merged stamp still has its log entry.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  isTimestamp,
  readFrontmatterText,
  readGenerated,
  readVerified,
  setFrontmatterKeys,
  yamlFlowMap,
  type StampEvent,
} from './okf.ts';

/** The keys `novadev knowledge log` writes. */
export const STAMP_KEYS = ['generated', 'verified', 'stale_after'] as const;
type StampKey = (typeof STAMP_KEYS)[number];

/** One side's header as the driver needs it: its stamps' values (undefined = absent) and its status. */
type Side = { stamps: Record<StampKey, unknown>; deprecated: boolean };

/** A line no concept holds: the stamp both sides changed, while git's text merge runs. */
const PLACEHOLDER = '__novadev_merge_stamp__';

function sideOf(text: string): Side | null {
  if (text.trim() === '') return { stamps: { generated: undefined, verified: undefined, stale_after: undefined }, deprecated: false };
  const read = readFrontmatterText(text.replace(/\r\n/g, '\n'));
  if (read.state !== 'ok') return null;
  const stamps = Object.fromEntries(STAMP_KEYS.map((key) => [key, read.data[key] ?? undefined])) as Record<StampKey, unknown>;
  return { stamps, deprecated: read.data.status === 'deprecated' };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The time of a stamp, or null when it is not a timestamp the driver can compare. */
function time(value: unknown): number | null {
  return isTimestamp(value) ? Date.parse(value) : null;
}

function renderVerified(events: readonly StampEvent[]): string {
  return ['', ...events.map((event) => `  - ${yamlFlowMap([['by', event.by], ['at', event.at]])}`)].join('\n');
}

/**
 * The value of each stamp BOTH sides changed, and changed differently, as the YAML text
 * `setFrontmatterKeys` takes (null: the key goes). A stamp one side left alone, or both changed
 * alike, is not in the answer: git's text merge settles it. A stamp it cannot read is not in it
 * either: the text merge shows it to a person.
 */
export function resolveStamps(base: string, ours: string, theirs: string): Partial<Record<StampKey, string | null>> {
  const o = sideOf(base);
  const a = sideOf(ours);
  const b = sideOf(theirs);
  const out: Partial<Record<StampKey, string | null>> = {};
  if (a === null || b === null) return out;
  const before = o?.stamps ?? { generated: undefined, verified: undefined, stale_after: undefined };
  for (const key of STAMP_KEYS) {
    const [va, vb, vo] = [a.stamps[key], b.stamps[key], before[key]];
    if (same(va, vb) || same(va, vo) || same(vb, vo)) continue;
    if (key === 'generated') {
      const ga = readGenerated(va);
      const gb = readGenerated(vb);
      if (!ga.ok || !gb.ok) continue;
      if (ga.value === null || gb.value === null) continue; // one side dropped it: a person decides
      const ta = time(ga.value.at);
      const tb = time(gb.value.at);
      if (ta === null || tb === null) continue;
      const won = tb > ta ? gb.value : ga.value;
      out.generated = yamlFlowMap([['by', won.by], ['at', won.at!]]);
    } else if (key === 'verified') {
      const ea = readVerified(va);
      const eb = readVerified(vb);
      if (!ea.ok || !eb.ok) continue;
      // Every actor's newest check, in the order ours lists them, then theirs' new actors.
      const newest = new Map<string, StampEvent>();
      for (const event of [...ea.value, ...eb.value]) {
        const kept = newest.get(event.by);
        if (kept === undefined || Date.parse(event.at) > Date.parse(kept.at)) newest.set(event.by, event);
      }
      out.verified = newest.size === 0 ? null : renderVerified([...newest.values()]);
    } else {
      if (va === undefined || vb === undefined) {
        // Removed on one side: kept removed only when that side deprecated the concept.
        const removedBy = va === undefined ? a : b;
        const kept = va === undefined ? vb : va;
        if (time(kept) === null) continue;
        out.stale_after = removedBy.deprecated ? null : (kept as string);
        continue;
      }
      const ta = time(va);
      const tb = time(vb);
      if (ta === null || tb === null) continue;
      out.stale_after = (tb > ta ? vb : va) as string;
    }
  }
  return out;
}

/** The text with each named stamp's value replaced by the placeholder — only where the key is present. */
function withPlaceholders(text: string, keys: readonly StampKey[]): string {
  const side = sideOf(text);
  if (side === null || text.trim() === '') return text;
  const updates = Object.fromEntries(keys.filter((key) => side.stamps[key] !== undefined).map((key) => [key, PLACEHOLDER]));
  if (Object.keys(updates).length === 0) return text;
  return setFrontmatterKeys(text, updates) ?? text;
}

/** Put the settled stamps where the placeholders are; a settled stamp git's merge dropped is added back. */
function withStamps(text: string, values: Partial<Record<StampKey, string | null>>, clean: boolean): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const seen = new Set<StampKey>();
  const out: string[] = [];
  for (const line of lines) {
    const m = /^([a-z_]+): __novadev_merge_stamp__$/.exec(line);
    const key = m?.[1] as StampKey | undefined;
    if (key === undefined || !Object.hasOwn(values, key)) {
      out.push(line);
      continue;
    }
    seen.add(key);
    const value = values[key]!;
    if (value === null) continue;
    const [head, ...rest] = value.split('\n');
    out.push(head === '' ? `${key}:` : `${key}: ${head}`, ...rest);
  }
  let merged = out.join(eol);
  if (clean) {
    const missing = Object.fromEntries(
      Object.entries(values).filter(([key, value]) => !seen.has(key as StampKey) && value !== null),
    );
    if (Object.keys(missing).length > 0) merged = setFrontmatterKeys(merged, missing) ?? merged;
  }
  return merged;
}

export type MergeLabels = { ours: string; base: string; theirs: string };
export type ConceptMerge = { text: string; conflicts: number };

/** git's own three-way text merge of three texts: the result and the number of conflicts. */
export function textMerge(base: string, ours: string, theirs: string, markerSize: number, labels: MergeLabels): ConceptMerge {
  const dir = mkdtempSync(join(tmpdir(), 'novadev-merge-'));
  try {
    const [o, a, b] = ['base', 'ours', 'theirs'].map((name) => join(dir, name));
    writeFileSync(o!, base);
    writeFileSync(a!, ours);
    writeFileSync(b!, theirs);
    const run = spawnSync(
      'git',
      ['merge-file', '-p', `--marker-size=${markerSize}`, '-L', labels.ours, '-L', labels.base, '-L', labels.theirs, a!, o!, b!],
      { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true },
    );
    if (run.error || run.status === null || run.status < 0 || run.status > 127) {
      throw new Error(`git merge-file failed: ${run.error?.message ?? run.stderr ?? `exit ${run.status}`}`);
    }
    return { text: run.stdout, conflicts: run.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Merge three versions of one concept: the stamps both sides changed are settled, the rest by git. */
export function mergeConcept(base: string, ours: string, theirs: string, markerSize = 7, labels: MergeLabels = { ours: 'ours', base: 'base', theirs: 'theirs' }): ConceptMerge {
  const values = resolveStamps(base, ours, theirs);
  const keys = Object.keys(values) as StampKey[];
  if (keys.length === 0) return textMerge(base, ours, theirs, markerSize, labels);
  const merged = textMerge(
    withPlaceholders(base, keys),
    withPlaceholders(ours, keys),
    withPlaceholders(theirs, keys),
    markerSize,
    labels,
  );
  return { text: withStamps(merged.text, values, merged.conflicts === 0), conflicts: merged.conflicts };
}

/**
 * `novadev merge-concept <base> <ours> <theirs> [marker size] [base label] [ours label] [theirs label]`
 * — what git runs (`%O %A %B %L %S %X %Y`). Writes the result over <ours>; exit 0 when clean, 1 on a
 * conflict (the markers are in the file), 2 on wrong arguments — any of them is "not merged" to git,
 * never a crash.
 */
export function conceptMergeCommand(args: readonly string[]): number {
  const [basePath, oursPath, theirsPath, size, baseLabel, oursLabel, theirsLabel] = args;
  if (!basePath || !oursPath || !theirsPath) {
    process.stderr.write('usage: novadev merge-concept <base> <ours> <theirs> [marker-size] [base-label ours-label theirs-label] — git runs it as the merge driver "novadev-concept"\n');
    return 2;
  }
  const label = (value: string | undefined, fallback: string) => (value && !/^%[SXY]$/.test(value) ? value : fallback);
  const markerSize = Number.parseInt(size ?? '', 10);
  const merged = mergeConcept(
    readFileSync(basePath, 'utf8'),
    readFileSync(oursPath, 'utf8'),
    readFileSync(theirsPath, 'utf8'),
    Number.isFinite(markerSize) && markerSize > 0 ? markerSize : 7,
    { ours: label(oursLabel, 'ours'), base: label(baseLabel, 'base'), theirs: label(theirsLabel, 'theirs') },
  );
  writeFileSync(oursPath, merged.text);
  return merged.conflicts === 0 ? 0 : 1;
}
