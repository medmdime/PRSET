#!/usr/bin/env bun
// Builds src/catalog/catalog.json from src/catalog/source/*.json (spec 15.2–15.3).
//   bun run catalog:build
// - validates every row against the closed vocabularies (fails the build on error)
// - rejects duplicate ids and dangling `alt` references
// - pre-computes the normalised search key `q` (never at runtime)

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { CatalogSourceSchema, DatasetI18nSchema, type Catalog, type CatalogExercise, type DatasetI18n } from '../src/catalog/types';
import { normalize } from '../src/domain/search';

const ROOT = join(import.meta.dir, '..');
const SRC = join(ROOT, 'src/catalog/source');
const OUT = join(ROOT, 'src/catalog/catalog.json');
const CATALOG_VERSION = 1;

/**
 * Illustration mapping written by scripts/build-media-map.ts (first step of
 * `catalog:build`): catalogue id → workout-guide illustration slug.
 */
function loadMediaMap(): Record<string, string> {
  const raw = JSON.parse(readFileSync(join(SRC, 'media-map.json'), 'utf8')) as { mapped?: Record<string, string> };
  return raw.mapped ?? {};
}

/** Localised instruction steps (es/it/tr/ru/zh/hi/pl/ko) per catalogue id — `source/i18n-steps.json`. */
function loadI18nSteps(): Record<string, DatasetI18n['steps']> {
  const raw = JSON.parse(readFileSync(join(SRC, 'i18n-steps.json'), 'utf8')) as { steps?: Record<string, unknown> };
  const out: Record<string, DatasetI18n['steps']> = {};
  for (const [id, steps] of Object.entries(raw.steps ?? {})) out[id] = DatasetI18nSchema.shape.steps.parse(steps);
  return out;
}

const mediaMap = loadMediaMap();
const i18nSteps = loadI18nSteps();

// Exercise files are numbered (`01-core.json` …); the other JSON files here are build inputs.
const files = readdirSync(SRC)
  .filter((f) => /^\d\d-.*\.json$/.test(f))
  .sort();
const rows: CatalogExercise[] = [];
const ids = new Set<string>();
let errors = 0;

for (const file of files) {
  const raw = JSON.parse(readFileSync(join(SRC, file), 'utf8')) as unknown[];
  raw.forEach((row, i) => {
    const parsed = CatalogSourceSchema.safeParse(row);
    if (!parsed.success) {
      errors++;
      console.error(`✗ ${file}[${i}] ${(row as { id?: string }).id ?? '?'}: ${parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`);
      return;
    }
    const r = parsed.data;
    if (ids.has(r.id)) {
      errors++;
      console.error(`✗ duplicate id ${r.id} in ${file}`);
      return;
    }
    ids.add(r.id);
    const variants = [r.fr, r.en, ...r.a].map(normalize).filter(Boolean);
    const q = [...new Set(variants.join(' ').split(' '))].join(' ');
    // The media slot is a key, not a URL: `wg:<slug>` names a bundled illustration
    // (resolved in src/lib/media.ts); null keeps the silhouette / initials.
    const slug = mediaMap[r.id];
    const steps = i18nSteps[r.id];
    rows.push({
      ...r,
      media: slug ? `wg:${slug}` : null,
      i18n: steps ? { names: r.i18n.names, steps } : r.i18n,
      q,
      qx: [...new Set(variants)].join('|'),
    });
  });
}

for (const id of [...Object.keys(mediaMap), ...Object.keys(i18nSteps)]) {
  if (!ids.has(id)) {
    errors++;
    console.error(`✗ media-map.json / i18n-steps.json name an unknown exercise "${id}"`);
  }
}

for (const r of rows) {
  if (r.alt && !ids.has(r.alt)) {
    errors++;
    console.error(`✗ ${r.id}: alt "${r.alt}" does not exist`);
  }
}

if (errors) {
  console.error(`\n${errors} error(s). catalog.json NOT written.`);
  process.exit(1);
}

rows.sort((a, b) => a.id.localeCompare(b.id));
const catalog: Catalog = { version: CATALOG_VERSION, builtAt: new Date().toISOString(), count: rows.length, exercises: rows };
writeFileSync(OUT, JSON.stringify(catalog));
const bytes = Buffer.byteLength(JSON.stringify(catalog));
const withSteps = rows.filter((r) => r.steps && r.steps.fr.length).length;
console.log(`✓ ${rows.length} exercises (${withSteps} with instructions) → src/catalog/catalog.json (${(bytes / 1024).toFixed(0)} KB)`);
