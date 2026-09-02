#!/usr/bin/env bun
// Merges src/i18n/_drafts/*.json ({ fr, en }) into src/i18n/fr.json and en.json.
//   bun run scripts/merge-i18n.ts
// Rules: deep merge, draft values override existing wording, existing keys are never removed;
// fails if fr/en key sets differ after the merge or if two drafts define the same key differently.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Dict = { [k: string]: string | Dict };
const ROOT = join(import.meta.dir, '..');
const DIR = join(ROOT, 'src/i18n');
const DRAFTS = join(DIR, '_drafts');

const flatten = (o: Dict, prefix = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') acc[key] = v;
    else Object.assign(acc, flatten(v, key));
    return acc;
  }, {});

function deepMerge(target: Dict, source: Dict, path: string[], conflicts: string[], seen: Map<string, string>) {
  for (const [k, v] of Object.entries(source)) {
    const p = [...path, k].join('.');
    if (typeof v === 'string') {
      if (seen.has(p) && seen.get(p) !== v) conflicts.push(p);
      seen.set(p, v);
      if (typeof target[k] === 'object') conflicts.push(`${p} (string vs object)`);
      target[k] = v;
    } else {
      if (typeof target[k] === 'string') conflicts.push(`${p} (object vs string)`);
      if (typeof target[k] !== 'object') target[k] = {};
      deepMerge(target[k] as Dict, v, [...path, k], conflicts, seen);
    }
  }
}

const fr = JSON.parse(readFileSync(join(DIR, 'fr.json'), 'utf8')) as Dict;
const en = JSON.parse(readFileSync(join(DIR, 'en.json'), 'utf8')) as Dict;
const before = Object.keys(flatten(fr)).length;
const conflicts: string[] = [];
const seenFr = new Map<string, string>();
const seenEn = new Map<string, string>();

for (const f of readdirSync(DRAFTS).filter((x) => x.endsWith('.json')).sort()) {
  const draft = JSON.parse(readFileSync(join(DRAFTS, f), 'utf8')) as { fr: Dict; en: Dict };
  deepMerge(fr, draft.fr, [], conflicts, seenFr);
  deepMerge(en, draft.en, [], conflicts, seenEn);
  console.log(`merged ${f}: ${Object.keys(flatten(draft.fr)).length} fr keys`);
}

const frKeys = new Set(Object.keys(flatten(fr)));
const enKeys = new Set(Object.keys(flatten(en)));
const missingEn = [...frKeys].filter((k) => !enKeys.has(k));
const missingFr = [...enKeys].filter((k) => !frKeys.has(k));
if (conflicts.length) console.error(`✗ conflicting definitions:\n  ${conflicts.join('\n  ')}`);
if (missingEn.length) console.error(`✗ keys missing in en.json:\n  ${missingEn.join('\n  ')}`);
if (missingFr.length) console.error(`✗ keys missing in fr.json:\n  ${missingFr.join('\n  ')}`);
if (conflicts.length || missingEn.length || missingFr.length) process.exit(1);

const sortKeys = (o: Dict): Dict =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : sortKeys(v)]));
writeFileSync(join(DIR, 'fr.json'), JSON.stringify(fr, null, 2) + '\n');
writeFileSync(join(DIR, 'en.json'), JSON.stringify(sortKeys(en), null, 2) + '\n');
console.log(`✓ fr.json: ${before} → ${frKeys.size} keys · en.json in sync`);
