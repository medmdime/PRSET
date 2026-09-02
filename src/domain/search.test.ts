import { describe, expect, test } from 'bun:test';

import { autoMap, levenshtein, matchTier, MatchTier, normalize, search } from './search';

const items = [
  { id: 'developpe-couche-barre', q: 'developpe couche barre barbell bench press dc' },
  { id: 'developpe-couche-halteres', q: 'developpe couche halteres dumbbell bench press' },
  { id: 'developpe-incline-barre', q: 'developpe incline barre incline barbell bench press' },
  { id: 'squat-barre', q: 'squat barre back squat barbell squat' },
  { id: 'souleve-de-terre', q: 'souleve de terre deadlift sdt' },
  { id: 'rowing-barre', q: 'rowing barre barbell row' },
];

describe('normalize (spec 15.3 a)', () => {
  test('strips accents, case and punctuation', () => {
    expect(normalize('DÉVELOPPÉ couché')).toBe('developpe couche');
    expect(normalize('Bench Press (Barbell)')).toBe('bench press barbell');
    expect(normalize('  Soulevé-de-terre  ')).toBe('souleve de terre');
  });
});

describe('levenshtein', () => {
  test('distance and early exit', () => {
    expect(levenshtein('developpe', 'developper')).toBe(1);
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('kitten', 'sitting', 2)).toBe(3); // > max → max+1
  });
});

describe('search tiers (spec 15.3 c)', () => {
  test('all listed spellings find "Développé couché"', () => {
    for (const q of ['développé couché', 'developpe couche', 'developper couche', 'bench', 'bench press', 'dc', 'couché', 'DÉVELOPPÉ']) {
      const res = search(items, q);
      expect(res.map((r) => r.id)).toContain('developpe-couche-barre');
    }
  });
  test('an exact name or alias beats a longer variant (Variant tier)', () => {
    const withVariants = [
      { id: 'developpe-couche-smith', q: 'developpe couche a la smith smith machine bench press', qx: 'developpe couche a la smith|smith machine bench press' },
      { id: 'developpe-couche-barre', q: 'developpe couche barre barbell bench press dc bench', qx: 'developpe couche|barbell bench press|dc|bench' },
      { id: 'squat-box', q: 'box squat squat sur box', qx: 'box squat|squat sur box' },
      { id: 'squat-barre', q: 'squat barbell back squat', qx: 'squat|barbell back squat' },
    ];
    expect(search(withVariants, 'bench')[0]!.id).toBe('developpe-couche-barre');
    expect(search(withVariants, 'developpe couche')[0]!.id).toBe('developpe-couche-barre');
    expect(search(withVariants, 'squat')[0]!.id).toBe('squat-barre');
    expect(matchTier('bench', withVariants[1]!.q, withVariants[1]!.qx)).toBe(MatchTier.Variant);
  });

  test('tier ordering', () => {
    expect(matchTier('developpe couche barre barbell bench press dc', items[0]!.q)).toBe(MatchTier.Exact);
    expect(matchTier('dev cou', items[0]!.q)).toBe(MatchTier.TokenPrefix);
    expect(matchTier('ouche', items[0]!.q)).toBe(MatchTier.Substring);
    expect(matchTier('developer', items[0]!.q)).toBe(MatchTier.Fuzzy);
    expect(matchTier('xyz', items[0]!.q)).toBe(MatchTier.None);
  });
  test('english gym words find their french counterpart', () => {
    expect(search(items, 'squat')[0]!.id).toBe('squat-barre');
    expect(search(items, 'deadlift')[0]!.id).toBe('souleve-de-terre');
    expect(search(items, 'row')[0]!.id).toBe('rowing-barre');
  });
  test('frequency beats alphabetical inside a tier, custom beats catalogue', () => {
    const byFreq = search(items, 'developpe', { frequency: { 'developpe-incline-barre': 9 } });
    expect(byFreq[0]!.id).toBe('developpe-incline-barre');
    const withCustom = search([...items, { id: 'custom-1', q: 'developpe couche perso' }], 'developpe couche', { customIds: new Set(['custom-1']) });
    expect(withCustom[0]!.id).toBe('custom-1');
  });
  test('empty query returns everything', () => {
    expect(search(items, '').length).toBe(items.length);
  });
});

describe('autoMap for CSV import (spec 15.3 d)', () => {
  test('confident single match', () => {
    expect(autoMap(items, 'Deadlift')?.id).toBe('souleve-de-terre');
    expect(autoMap(items, 'Back Squat')?.id).toBe('squat-barre');
  });
  test('ambiguous → null so the user decides', () => {
    // "bench press" prefixes both barbell and dumbbell bench press
    expect(autoMap(items, 'Bench Press')).toBeNull();
    expect(autoMap(items, 'Cable Woodchopper')).toBeNull();
  });
});
