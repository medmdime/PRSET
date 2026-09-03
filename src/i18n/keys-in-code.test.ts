import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import fr from './fr.json';

type Dict = { [k: string]: string | Dict };
const flatten = (o: Dict, prefix = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') acc[key] = v;
    else Object.assign(acc, flatten(v, key));
    return acc;
  }, {});

const SRC = join(import.meta.dir, '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === 'i18n') continue;
      walk(full, out);
    } else if ((entry.endsWith('.ts') || entry.endsWith('.tsx')) && !entry.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

/** Literal keys in t('…'), t("…") or i18n.t('…'). Template literals (dynamic keys) are skipped. */
function collectKeys(source: string): string[] {
  const keys: string[] = [];
  const re = /(?:^|[^\w$.])t\(\s*['"]([^'"]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) keys.push(m[1]!);
  const reI18n = /i18n\.t\(\s*['"]([^'"]+)['"]/g;
  while ((m = reI18n.exec(source)) !== null) keys.push(m[1]!);
  return keys;
}

describe('i18n keys used in code', () => {
  const dict = flatten(fr as Dict);

  test('every literal t() key exists in fr.json (or as a plural _one pair)', () => {
    const missing: string[] = [];
    for (const file of walk(SRC)) {
      const source = readFileSync(file, 'utf8');
      for (const key of collectKeys(source)) {
        if (!(key in dict) && !(`${key}_one` in dict)) missing.push(`${file}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  test('no t() fallbacks in code', () => {
    const offenders: string[] = [];
    // The t() fallback option is forbidden — split the needle so this file stays grep-clean.
    const needle = `default${'Value'}`;
    for (const file of walk(SRC)) {
      const source = readFileSync(file, 'utf8');
      if (source.includes(needle)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});
