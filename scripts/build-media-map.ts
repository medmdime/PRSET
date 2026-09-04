#!/usr/bin/env bun
// Maps the bundled catalogue to free-exercise-db photos (H-005).
//   bun scripts/build-media-map.ts [--local <path>] [--check]
// - fetches https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json
//   (--local reads a previously downloaded copy; env FEDB_JSON does the same)
// - matches catalogue entries by normalised English name `en` (lower-case,
//   accents/punctuation stripped, synonym table), then aliases
// - applies the manual overrides in src/catalog/source/media-map.json
//   (`overrides`: catalogue id → free-exercise-db name, or null to force unmapped)
// - rewrites media-map.json (`mapped` catalogue id → free-exercise-db id, `unmapped`)
//   and prints mapped/unmapped counts; `scripts/build-catalog.ts` then writes
//   `media: "fedb:<id>"` into the built src/catalog/catalog.json.
// - `--check` exits 1 when coverage drops below 240 mapped (acceptance criterion).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const MAP_PATH = join(ROOT, 'src/catalog/source/media-map.json');
const SOURCE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const MIN_MAPPED = 240;

/** Canonical synonyms so "Pulley" meets "Cable" and "Curls" meets "Curl". */
const SYNONYMS: Record<string, string> = {
  dbs: 'dumbbell',
  db: 'dumbbell',
  dumbell: 'dumbbell',
  dumbells: 'dumbbell',
  dumbbells: 'dumbbell',
  bbs: 'barbell',
  bb: 'barbell',
  barbells: 'barbell',
  ez: 'ezbar',
  ezbars: 'ezbar',
  eez: 'ezbar',
  pulley: 'cable',
  pulleys: 'cable',
  cables: 'cable',
  elastic: 'band',
  elastics: 'band',
  bands: 'band',
  resistance: 'band',
  battling: 'battle',
  ropes: 'rope',
  kb: 'kettlebell',
  kbs: 'kettlebell',
  bodyweight: 'body',
  curls: 'curl',
  flyes: 'fly',
  flies: 'fly',
  raises: 'raise',
  extensions: 'extension',
  presses: 'press',
  pushdowns: 'pushdown',
  pulldowns: 'pulldown',
  crossovers: 'crossover',
  kickbacks: 'kickback',
  dips: 'dip',
  ups: 'up',
  chinups: 'chinup',
  pullups: 'pullup',
  situps: 'situp',
  lunges: 'lunge',
  squats: 'squat',
  rows: 'row',
  shrugs: 'shrug',
};

const STOPWORDS = new Set(['the', 'with', 'a', 'an', 'over', 'of', 'off', 'on', 'and']);

/** Normalised English name: lower-case, accents/punctuation stripped, synonyms applied. */
export function normalizeMediaName(value: string): string {
  const ascii = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return ascii
    .split(' ')
    .filter((t) => t && !STOPWORDS.has(t))
    .map((t) => SYNONYMS[t] ?? t)
    .join(' ');
}

/** Dice coefficient over token sets (0..1). */
export function tokenScore(a: string, b: string): number {
  const ta = new Set(a.split(' ').filter(Boolean));
  const tb = new Set(b.split(' ').filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return (2 * inter) / (ta.size + tb.size);
}

interface FedbExercise {
  id: string;
  name: string;
  images: string[];
}

interface CatalogRow {
  id: string;
  en: string;
  a?: string[];
}

interface MediaMapFile {
  source: string;
  fetchedAt: string;
  overrides: Record<string, string | null>;
  mapped: Record<string, string>;
  unmapped: string[];
}

function loadCatalogRows(): CatalogRow[] {
  const files = readdirSync(join(ROOT, 'src/catalog/source'))
    .filter((f: string) => f.endsWith('.json') && f !== 'media-map.json')
    .sort();
  const rows: CatalogRow[] = [];
  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(ROOT, 'src/catalog/source', file), 'utf8')) as CatalogRow[];
    for (const r of raw) rows.push({ id: r.id, en: r.en, a: r.a ?? [] });
  }
  return rows;
}

async function loadFedb(localPath: string | null): Promise<FedbExercise[]> {
  if (localPath) return JSON.parse(readFileSync(localPath, 'utf8')) as FedbExercise[];
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`fetch ${SOURCE}: HTTP ${res.status}`);
  return (await res.json()) as FedbExercise[];
}

export function matchCatalog(
  rows: CatalogRow[],
  fedb: FedbExercise[],
  overrides: Record<string, string | null>,
): { mapped: Record<string, string>; unmapped: string[] } {
  // Entries without the two frames cannot be displayed — never map to them.
  const usable = fedb.filter((f) => f.images.length >= 2 && f.images[0]!.startsWith(`${f.id}/`));
  const byNorm = new Map<string, FedbExercise[]>();
  const byName = new Map<string, FedbExercise>();
  for (const f of usable) {
    const key = normalizeMediaName(f.name);
    const arr = byNorm.get(key) ?? [];
    arr.push(f);
    byNorm.set(key, arr);
    byName.set(f.name, f);
  }
  const normOf = new Map(usable.map((f) => [f.name, normalizeMediaName(f.name)] as const));

  const mapped: Record<string, string> = {};
  const unmapped: string[] = [];
  for (const row of rows) {
    // Manual override wins (null forces unmapped).
    if (row.id in overrides) {
      const name = overrides[row.id];
      if (name == null) {
        unmapped.push(row.id);
        continue;
      }
      const target = byName.get(name);
      if (!target) {
        console.error(`✗ override ${row.id}: unknown free-exercise-db name "${name}"`);
        unmapped.push(row.id);
        continue;
      }
      mapped[row.id] = target.id;
      continue;
    }
    // Pass 1: exact normalised match on `en`, then on aliases (unique only).
    let found: FedbExercise | null = null;
    for (const candidate of [row.en, ...(row.a ?? []).filter((x) => x.length > 3)]) {
      const hits = byNorm.get(normalizeMediaName(candidate)) ?? [];
      if (hits.length === 1) {
        found = hits[0]!;
        break;
      }
    }
    // Pass 2: best token-set score (≥ 0.8 with a margin over the runner-up).
    if (!found) {
      const cands = [row.en, ...(row.a ?? []).filter((x) => x.length > 3)].map(normalizeMediaName);
      let best: FedbExercise | null = null;
      let bestScore = 0;
      let second = 0;
      for (const f of usable) {
        const fn = normOf.get(f.name) ?? '';
        let s = 0;
        for (const c of cands) s = Math.max(s, tokenScore(c, fn));
        if (s > bestScore) {
          second = bestScore;
          bestScore = s;
          best = f;
        } else if (s > second) {
          second = s;
        }
      }
      if (best && bestScore >= 0.75 && bestScore - second >= 0.05) found = best;
    }
    if (found) mapped[row.id] = found.id;
    else unmapped.push(row.id);
  }
  return { mapped, unmapped };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');
  const localIdx = args.indexOf('--local');
  const localPath = localIdx >= 0 ? args[localIdx + 1]! : (process.env.FEDB_JSON ?? null);

  const previous = JSON.parse(readFileSync(MAP_PATH, 'utf8')) as MediaMapFile;
  const fedb = await loadFedb(localPath);
  // Sanity: every entry must expose the two frames under its id directory.
  let badImages = 0;
  for (const f of fedb) {
    if (f.images.length < 2 || !f.images[0]!.startsWith(`${f.id}/`)) badImages++;
  }
  if (badImages > 0) console.error(`✗ ${badImages} entries without the expected <id>/0.jpg + <id>/1.jpg frames`);
  const rows = loadCatalogRows();
  const { mapped, unmapped } = matchCatalog(rows, fedb, previous.overrides ?? {});
  const out: MediaMapFile = {
    source: SOURCE,
    fetchedAt: new Date().toISOString(),
    overrides: previous.overrides ?? {},
    mapped,
    unmapped,
  };
  writeFileSync(MAP_PATH, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`✓ ${Object.keys(mapped).length} mapped, ${unmapped.length} unmapped (${rows.length} catalogue) → src/catalog/source/media-map.json`);
  if (unmapped.length > 0) console.log(`  unmapped: ${unmapped.join(', ')}`);
  if (checkOnly && Object.keys(mapped).length < MIN_MAPPED) {
    console.error(`✗ coverage ${Object.keys(mapped).length} < ${MIN_MAPPED}`);
    process.exit(1);
  }
}
