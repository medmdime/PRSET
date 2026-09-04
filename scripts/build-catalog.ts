#!/usr/bin/env bun
// Builds src/catalog/catalog.json from src/catalog/source/*.json (spec 15.2–15.3).
//   bun run catalog:build
// - validates every row against the closed vocabularies (fails the build on error)
// - rejects duplicate ids and dangling `alt` references
// - pre-computes the normalised search key `q` (never at runtime)

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { CatalogSourceSchema, type Catalog, type CatalogExercise } from '../src/catalog/types';
import { normalize } from '../src/domain/search';

const ROOT = join(import.meta.dir, '..');
const SRC = join(ROOT, 'src/catalog/source');
const OUT = join(ROOT, 'src/catalog/catalog.json');
const CATALOG_VERSION = 1;

/** free-exercise-db photo mapping (H-005): catalogue id → free-exercise-db id. */
function loadMediaMap(): Record<string, string> {
  try {
    const raw = JSON.parse(readFileSync(join(SRC, 'media-map.json'), 'utf8')) as {
      mapped?: Record<string, string>;
    };
    return raw.mapped ?? {};
  } catch {
    return {};
  }
}

const mediaMap = loadMediaMap();

const files = readdirSync(SRC)
  .filter((f) => f.endsWith('.json') && f !== 'media-map.json')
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
    // H-005: the free-exercise-db photo fills the media slot (`fedb:<id>`);
    // a licensed GIF source later only changes the URL resolver (`src/lib/media.ts`).
    const fedb = mediaMap[r.id];
    rows.push({ ...r, media: fedb ? `fedb:${fedb}` : r.media, q, qx: [...new Set(variants)].join('|') });
  });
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
