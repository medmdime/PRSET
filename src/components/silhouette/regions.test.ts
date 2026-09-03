import { describe, expect, test } from 'bun:test';

import { HEAT_OPACITY, REGIONS, heatLevel, regionsFor } from './regions';
import type { Muscle } from '@/domain/enums';

const MUSCLES: Muscle[] = ['pectoraux','dos','trapezes','lombaires','epaules','biceps','triceps','avant_bras','abdominaux','quadriceps','ischio_jambiers','fessiers','mollets','adducteurs_abducteurs','cardio','corps_entier'];

const byView = (view: 'front' | 'back') => REGIONS.filter((r) => r.view === view);
const musclesOf = (regions: { muscle: Muscle }[]) => new Set(regions.map((r) => r.muscle));
const CMD_RE = /[MmLlHhVvCcSsQqTtAaZz]/g;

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
  test('front and back are different anatomical drawings', () => {
    const front = byView('front');
    const back = byView('back');
    expect(front.length).toBeGreaterThan(0);
    expect(back.length).toBeGreaterThan(0);
    expect(front.map((r) => r.id)).not.toEqual(back.map((r) => r.id));
    expect(musclesOf(front)).not.toEqual(musclesOf(back));
  });
  test('region placement matches anatomy (spec 05.2a)', () => {
    const front = musclesOf(byView('front'));
    const back = musclesOf(byView('back'));
    for (const m of ['pectoraux', 'biceps', 'abdominaux', 'quadriceps'] as Muscle[]) {
      expect(front.has(m)).toBe(true);
      expect(back.has(m)).toBe(false);
    }
    for (const m of ['dos', 'lombaires', 'triceps', 'fessiers', 'ischio_jambiers'] as Muscle[]) {
      expect(back.has(m)).toBe(true);
      expect(front.has(m)).toBe(false);
    }
    for (const m of ['trapezes', 'epaules', 'avant_bras', 'mollets', 'adducteurs_abducteurs'] as Muscle[]) {
      expect(front.has(m)).toBe(true);
      expect(back.has(m)).toBe(true);
    }
  });
  test('d starts with M, more than one command, no NaN', () => {
    for (const r of REGIONS) {
      expect(r.d.startsWith('M')).toBe(true);
      expect(r.d.match(CMD_RE)?.length ?? 0).toBeGreaterThan(1);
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