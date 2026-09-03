import { describe, expect, test } from 'bun:test';

import { HEAT_OPACITY, REGIONS, heatLevel, regionsFor } from './regions';
import type { Muscle } from '@/domain/enums';

const MUSCLES: Muscle[] = ['pectoraux','dos','trapezes','lombaires','epaules','biceps','triceps','avant_bras','abdominaux','quadriceps','ischio_jambiers','fessiers','mollets','adducteurs_abducteurs','cardio','corps_entier'];

describe('regions', () => {
  test('every muscle except cardio has region', () => {
    for (const m of MUSCLES) {
      const regs = regionsFor(m);
      if (m === 'cardio') expect(regs.length).toBe(0);
      else expect(regs.length).toBeGreaterThan(0);
    }
  });
  test('corps_entier returns all', () => {
    expect(regionsFor('corps_entier').length).toBe(REGIONS.length);
  });
  test('d starts with M and no NaN', () => {
    for (const r of REGIONS) {
      expect(r.d.startsWith('M')).toBe(true);
      expect(r.d.includes('NaN')).toBe(false);
    }
  });
  test('heatLevel', () => {
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(10, 10)).toBe(4);
    expect(heatLevel(1, 10)).toBe(1);
    expect(HEAT_OPACITY[4]).toBe(0.9);
  });
});
