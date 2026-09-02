import { describe, expect, test } from 'bun:test';

import en from './en.json';
import fr from './fr.json';

type Dict = { [k: string]: string | Dict };
const flatten = (o: Dict, prefix = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') acc[key] = v;
    else Object.assign(acc, flatten(v, key));
    return acc;
  }, {});

describe('i18n dictionaries', () => {
  const f = flatten(fr as Dict);
  const e = flatten(en as Dict);

  test('en.json has every fr.json key and nothing more', () => {
    const missingEn = Object.keys(f).filter((k) => !(k in e));
    const missingFr = Object.keys(e).filter((k) => !(k in f));
    expect(missingEn).toEqual([]);
    expect(missingFr).toEqual([]);
  });

  test('no empty strings and interpolation placeholders match between languages', () => {
    for (const [k, v] of Object.entries(f)) {
      expect(v.trim().length, k).toBeGreaterThan(0);
      const pf = (v.match(/{{\w+}}/g) ?? []).sort();
      const pe = (e[k]!.match(/{{\w+}}/g) ?? []).sort();
      expect(pe, k).toEqual(pf);
    }
  });

  test('plural keys come in pairs (_one / _other)', () => {
    for (const k of Object.keys(f)) {
      if (k.endsWith('_one')) expect(k.replace(/_one$/, '_other') in f, k).toBe(true);
      if (k.endsWith('_other')) expect(k.replace(/_other$/, '_one') in f, k).toBe(true);
    }
  });
});
