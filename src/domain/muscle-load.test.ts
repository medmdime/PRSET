import { describe, expect, test } from 'bun:test';

import { heatLevel, muscleHeat, muscleLoads } from './muscle-load';

describe('muscle load', () => {
  test('a set counts 1 for the primary muscle and half for each secondary', () => {
    const loads = muscleLoads([
      { primaryMuscle: 'pectoraux', secondaryMuscles: ['triceps', 'epaules'], sets: 4 },
      { primaryMuscle: 'triceps', secondaryMuscles: [], sets: 3 },
    ]);
    expect(loads).toEqual({ pectoraux: 4, triceps: 5, epaules: 2 });
  });

  test('an exercise without a completed set brings nothing', () => {
    expect(muscleLoads([{ primaryMuscle: 'dos', secondaryMuscles: ['biceps'], sets: 0 }])).toEqual({});
    expect(muscleHeat([{ primaryMuscle: 'dos', secondaryMuscles: ['biceps'], sets: 0 }])).toEqual({});
  });

  test('the most loaded muscle is at 4, a secondary one stays lighter', () => {
    const heat = muscleHeat([{ primaryMuscle: 'pectoraux', secondaryMuscles: ['triceps', 'epaules'], sets: 4 }]);
    expect(heat.pectoraux).toBe(4);
    expect(heat.triceps).toBe(2);
    expect(heat.epaules).toBe(2);
    expect(heat.dos).toBeUndefined();
  });

  test('a muscle listed as its own secondary is not counted twice', () => {
    expect(muscleLoads([{ primaryMuscle: 'biceps', secondaryMuscles: ['biceps'], sets: 2 }])).toEqual({ biceps: 2 });
  });

  test('heatLevel', () => {
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(1, 10)).toBe(1);
    expect(heatLevel(5, 10)).toBe(2);
    expect(heatLevel(10, 10)).toBe(4);
    expect(heatLevel(3, 0)).toBe(0);
  });
});
