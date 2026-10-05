import { describe, expect, test } from 'bun:test';

import { REGIONS, heatLevel, regionLevel, regionsFor } from './regions';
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
  });
  test('primary muscles are the strongest red, secondary ones lighter, the rest stays grey', () => {
    const shown = { primary: ['pectoraux'] as Muscle[], secondary: ['triceps'] as Muscle[] };
    expect(regionLevel('pectoraux', shown)).toBe(4);
    expect(regionLevel('triceps', shown)).toBe(2);
    expect(regionLevel('dos', shown)).toBe(0);
  });
  test('whole body lifts every region a little, without hiding the muscles named', () => {
    expect(regionLevel('dos', { primary: ['corps_entier'] })).toBe(1);
    expect(regionLevel('dos', { primary: ['corps_entier', 'dos'] })).toBe(4);
    expect(regionLevel('mollets', { heat: { corps_entier: 4, dos: 3 } })).toBe(1);
    expect(regionLevel('dos', { heat: { corps_entier: 4, dos: 3 } })).toBe(3);
  });
  test('a heat map decides alone: roles are ignored', () => {
    expect(regionLevel('pectoraux', { primary: ['pectoraux'], heat: { dos: 2 } })).toBe(0);
    expect(regionLevel('dos', { primary: ['pectoraux'], heat: { dos: 2 } })).toBe(2);
  });
});