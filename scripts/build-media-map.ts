#!/usr/bin/env bun
// H-011: map the catalogue EN names to exercises-dataset entries (GymVisual GIFs).
//   bun run scripts/build-media-map.ts
// - fetches https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json
//   at build time, cached under `.scratch/` (never committed — the 1 324-entry file is ~10 MB)
// - matches our `en` names against the dataset `name` (single-language English) with
//   normalisation + a synonym table (barbell/bar, dumbbell/haltère, cable/poulie) +
//   `src/catalog/source/media-map.json` manual overrides (dataset name, or null to
//   force unmapped when no dataset GIF shows the right movement)
// - patches `src/catalog/catalog.json` in place: `media: "gv:<id>-<media_id>"` and an
//   `i18n` block `{ names, steps }` for mapped entries (empty block otherwise).
//   The dataset ships localised `instruction_steps` in es/it/tr/ru/zh/hi/pl/ko (+en/fr);
//   it has NO localised names, so `names` stays empty and `exerciseName()` falls
//   back to en/fr for those locales (see src/catalog/index.ts).
// - prints coverage (target ≥ 85 % of the catalogue) and the unmapped ids; exits 1
//   below 260 mapped entries so CI fails loudly instead of shipping bare rows.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const SCRATCH = join(ROOT, '.scratch');
const CACHE = join(SCRATCH, 'exercises-dataset.json');
const MAP_OVERRIDES = join(ROOT, 'src/catalog/source/media-map.json');
const OUT = join(ROOT, 'src/catalog/catalog.json');
const DATASET_URL =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json';
const MIN_MAPPED = 260;

/** The eight non-FR/EN dataset languages stored in the `i18n` block. */
export const DATASET_LOCALES = ['es', 'it', 'tr', 'ru', 'zh', 'hi', 'pl', 'ko'] as const;

interface DatasetEntry {
  id: string;
  name: string;
  media_id: string;
  instruction_steps?: Record<string, string[]>;
}

interface CatalogRow {
  id: string;
  en: string;
  a: string[];
  media?: string | null;
  i18n?: { names: Record<string, string>; steps: Record<string, string[]> };
  [k: string]: unknown;
}

/** lowercase → strip diacritics → punctuation to spaces → collapse spaces. */
export function normalizeMediaName(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const stemToken = (t: string): string => {
  if (t.endsWith('ies') && t.length > 4) return t.slice(0, -3) + 'y';
  if (t.endsWith('es') && t.length > 4) return t.slice(0, -2);
  if (t.endsWith('s') && t.length > 3 && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
};

/**
 * Synonym table (H-011 §1): English gym abbreviations plus the French equipment
 * words our aliases use (haltère → dumbbell, barre → barbell, poulie → cable).
 */
export function applyMediaSynonyms(input: string): string {
  return ` ${input} `
    .replace(/\bhalteres?\b/g, ' dumbbell ')
    .replace(/\bbarres?\b/g, ' barbell ')
    .replace(/\bpoulies?\b/g, ' cable ')
    .replace(/\bpoids du corps\b/g, ' bodyweight ')
    .replace(/\bdb\b/g, ' dumbbell ')
    .replace(/\bbb\b/g, ' barbell ')
    .replace(/\bbar\b/g, ' barbell ')
    .replace(/\bpullups?\b/g, ' pull up ')
    .replace(/\bpushups?\b/g, ' push up ')
    .replace(/\bsitups?\b/g, ' sit up ')
    .replace(/\bchinups?\b/g, ' chin up ')
    .replace(/\bdips\b/g, ' dip ')
    .replace(/\s+/g, ' ')
    .trim();
}

const EQUIP_WORDS = [
  'barbell',
  'dumbbell',
  'cable',
  'machine',
  'smith',
  'band',
  'kettlebell',
  'bodyweight',
  'weighted',
  'assisted',
];

function splitParen(en: string): { base: string; equip: string } {
  const m = en.match(/^(.*)\(([^)]+)\)\s*$/);
  if (!m) return { base: normalizeMediaName(en), equip: '' };
  return { base: normalizeMediaName(m[1] ?? ''), equip: normalizeMediaName(m[2] ?? '') };
}

interface DsIndex {
  raw: DatasetEntry;
  norm: string;
  toks: Set<string>;
}

function buildIndex(dataset: DatasetEntry[]): { list: DsIndex[]; byName: Map<string, DsIndex> } {
  const list: DsIndex[] = dataset.map((e) => {
    const norm = normalizeMediaName(e.name);
    return { raw: e, norm, toks: new Set(norm.split(' ').map(stemToken)) };
  });
  const byName = new Map<string, DsIndex>();
  for (const d of list) if (!byName.has(d.norm)) byName.set(d.norm, d);
  return { list, byName };
}

/** Score one normalised query against the dataset; null when nothing is close. */
function scoreQuery(
  query: string,
  equipTokens: Set<string>,
  { list, byName }: { list: DsIndex[]; byName: Map<string, DsIndex> },
): { entry: DsIndex; score: number } | null {
  const q = query.replace(/\bvariant\b/g, '').replace(/\s+/g, ' ').trim();
  if (!q) return null;
  const direct = byName.get(q);
  if (direct) return { entry: direct, score: 100 };
  const qSet = new Set(q.split(' ').map(stemToken));
  // Substring matches must land on word boundaries: short aliases ("dm", "dc")
  // would otherwise match inside longer words ("lanDMine").
  const boundary = new RegExp(`(^| )${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`);
  let best: { entry: DsIndex; score: number } | null = null;
  for (const d of list) {
    let score: number;
    if (boundary.test(d.norm)) {
      score = 80;
    } else {
      let shared = 0;
      for (const t of qSet) if (d.toks.has(t)) shared++;
      const overlap = shared / qSet.size;
      if (overlap < 0.6) continue;
      score = 40 + overlap * 30;
    }
    for (const t of equipTokens) if (d.toks.has(t)) score += 4;
    score -= d.norm.length * 0.05;
    if (!best || score > best.score) best = { entry: d, score };
  }
  return best && best.score >= 40 ? best : null;
}

/** Map one catalogue row to a dataset entry (override hit carries `via: 'override'`). */
export function mapCatalogRow(
  row: { id: string; en: string; a: string[] },
  index: { list: DsIndex[]; byName: Map<string, DsIndex> },
  overrides: Record<string, string | null>,
): { entry: DatasetEntry; via: 'override' | 'auto' } | null {
  if (row.id in overrides) {
    const name = overrides[row.id];
    if (name == null) return null;
    const hit = index.byName.get(normalizeMediaName(name));
    if (hit) return { entry: hit.raw, via: 'override' };
    console.error(`✗ override "${row.id}" → dataset name "${name}" not found`);
    return null;
  }
  const { base, equip } = splitParen(row.en);
  const equipTokens = new Set(
    `${equip} ${base}`
      .split(' ')
      .map(stemToken)
      .filter((t) => EQUIP_WORDS.map(stemToken).includes(t)),
  );
  const queries = [
    normalizeMediaName(row.en),
    base,
    applyMediaSynonyms(base),
    ...row.a.map((a) => applyMediaSynonyms(normalizeMediaName(a))),
  ];
  // Equipment-prefix/suffix variants: the dataset puts the implement first
  // ("barbell bench press") while we parenthesise it ("Bench Press (Barbell)").
  for (const w of EQUIP_WORDS) {
    queries.push(`${w} ${base}`, `${base} ${w}`);
  }
  let best: { entry: DsIndex; score: number } | null = null;
  for (const q of [...new Set(queries)]) {
    const r = scoreQuery(q, equipTokens, index);
    if (r && (!best || r.score > best.score)) best = r;
  }
  return best ? { entry: best.entry.raw, via: 'auto' } : null;
}

async function loadDataset(): Promise<DatasetEntry[]> {
  if (existsSync(CACHE)) {
    const cached = JSON.parse(readFileSync(CACHE, 'utf8')) as DatasetEntry[];
    console.log(`dataset cache hit: ${cached.length} entries (${CACHE})`);
    return cached;
  }
  const res = await fetch(DATASET_URL);
  if (!res.ok) throw new Error(`dataset fetch failed: HTTP ${res.status}`);
  const data = (await res.json()) as DatasetEntry[];
  mkdirSync(SCRATCH, { recursive: true });
  writeFileSync(CACHE, JSON.stringify(data));
  console.log(`dataset downloaded: ${data.length} entries (cached, never committed)`);
  return data;
}

async function main(): Promise<void> {
  const dataset = await loadDataset();
  const index = buildIndex(dataset);
  const overrides = (
    existsSync(MAP_OVERRIDES) ? JSON.parse(readFileSync(MAP_OVERRIDES, 'utf8')) : {}
  ) as Record<string, string | null>;
  const catalog = JSON.parse(readFileSync(OUT, 'utf8')) as { exercises: CatalogRow[] } & Record<
    string,
    unknown
  >;

  let mapped = 0;
  let viaOverride = 0;
  const unmapped: string[] = [];
  for (const row of catalog.exercises) {
    const hit = mapCatalogRow(row, index, overrides);
    if (!hit) {
      row.media = null;
      row.i18n = { names: {}, steps: {} };
      unmapped.push(row.id);
      continue;
    }
    mapped++;
    if (hit.via === 'override') viaOverride++;
    row.media = `gv:${hit.entry.id}-${hit.entry.media_id}`;
    const steps: Record<string, string[]> = {};
    for (const lang of DATASET_LOCALES) {
      const arr = hit.entry.instruction_steps?.[lang];
      if (Array.isArray(arr) && arr.length > 0) steps[lang] = arr;
    }
    // The dataset names are English-only: `names` stays empty and
    // `exerciseName()` falls back to en/fr for those locales.
    row.i18n = { names: {}, steps };
  }

  if (mapped < MIN_MAPPED) {
    console.error(`✗ coverage below target (${MIN_MAPPED}). catalog.json NOT written.`);
    process.exit(1);
  }
  // Pretty-printed so each `"media": "gv:…"` sits on its own line (H-011
  // acceptance greps it with `grep -c`).
  writeFileSync(OUT, JSON.stringify(catalog, null, 1));
  const pct = ((mapped / catalog.exercises.length) * 100).toFixed(1);  console.log(
    `✓ ${mapped}/${catalog.exercises.length} (${pct} %, ${viaOverride} via overrides) → src/catalog/catalog.json`,
  );
  if (unmapped.length > 0) {
    console.log(`unmapped (${unmapped.length}):`);
    for (const id of unmapped) console.log(`  - ${id}`);
  }
}

if (import.meta.main) {
  await main();
}
