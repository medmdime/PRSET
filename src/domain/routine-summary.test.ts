import { describe, expect, test } from 'bun:test';

import { countSets, summarizeSets, targetParts } from './routine-summary';

const reps = (min: number | null, max: number | null, setType = 'N') => ({ setType, targetRepsMin: min, targetRepsMax: max });

describe('summarizeSets', () => {
  test('warm-ups are counted apart and never widen the span', () => {
    const s = summarizeSets([reps(15, 15, 'W'), reps(8, 12), reps(8, 12), reps(6, 10)], 'weight_reps');
    expect(s).toEqual({ warmups: 1, work: 3, range: '6–12', kind: 'reps' });
  });
  test('identical fixed targets collapse to one number', () => {
    expect(summarizeSets([reps(5, 5), reps(5, 5)], 'weight_reps').range).toBe('5');
  });
  test('a lone min is a fixed target', () => {
    expect(summarizeSets([reps(8, null), reps(10, null)], 'reps').range).toBe('8–10');
  });
  test('failure and drop sets are work sets', () => {
    const s = summarizeSets([reps(8, 8), reps(8, 8, 'F'), reps(12, 12, 'D')], 'weight_reps');
    expect(s.work).toBe(3);
    expect(s.range).toBe('8–12');
  });
  test('warm-ups only: the span falls back to them', () => {
    expect(summarizeSets([reps(10, 10, 'W')], 'weight_reps')).toEqual({ warmups: 1, work: 0, range: '10', kind: 'reps' });
  });
  test('no target at all', () => {
    expect(summarizeSets([reps(null, null), reps(null, null)], 'weight_reps')).toEqual({ warmups: 0, work: 2, range: null, kind: 'reps' });
  });
  test('duration', () => {
    const s = summarizeSets([{ targetDurationS: 30 }, { targetDurationS: 60 }], 'duration');
    expect(s).toEqual({ warmups: 0, work: 2, range: '0:30–1:00', kind: 'duration' });
  });
  test('cardio leads with distance, in the locale', () => {
    expect(summarizeSets([{ targetDistanceM: 5000, targetDurationS: 1500 }], 'cardio').range).toBe('5 km');
    expect(summarizeSets([{ targetDistanceM: 2500 }, { targetDistanceM: 5000 }], 'cardio', 'en').range).toBe('2.5–5 km');
  });
  test('cardio without distance falls back to time', () => {
    expect(summarizeSets([{ targetDurationS: 1200 }], 'cardio')).toEqual({ warmups: 0, work: 1, range: '20:00', kind: 'duration' });
  });
  test('empty', () => {
    expect(summarizeSets([], 'weight_reps')).toEqual({ warmups: 0, work: 0, range: null, kind: 'reps' });
  });
});

describe('targetParts', () => {
  test('never carries the set type', () => {
    expect(targetParts({ setType: 'W', targetRepsMin: 8, targetRepsMax: 8 }, 'weight_reps')).toEqual({ main: '8', kind: 'reps', extras: [] });
  });
  test('range, weight in the unit, rpe in the locale', () => {
    const set = { targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: 82.5, targetRpe: 8.5 };
    expect(targetParts(set, 'weight_reps', 'kg', 'fr')).toEqual({ main: '8–12', kind: 'reps', extras: ['82,5 kg', 'RPE 8,5'] });
    expect(targetParts(set, 'weight_reps', 'kg', 'en').extras).toEqual(['82.5 kg', 'RPE 8.5']);
  });
  test('weight converts to lb', () => {
    expect(targetParts({ targetRepsMin: 5, targetRepsMax: 5, targetWeightKg: 100 }, 'weight_reps', 'lb').extras).toEqual(['220,46 lb']);
  });
  test('no target', () => {
    expect(targetParts({}, 'weight_reps')).toEqual({ main: null, kind: 'reps', extras: [] });
  });
  test('duration and cardio', () => {
    expect(targetParts({ targetDurationS: 90 }, 'duration')).toEqual({ main: '1:30', kind: 'duration', extras: [] });
    expect(targetParts({ targetDistanceM: 5000, targetDurationS: 1500 }, 'cardio')).toEqual({ main: '5 km', kind: 'distance', extras: ['25:00'] });
  });
});

describe('countSets', () => {
  test('sums across exercises', () => {
    expect(countSets([{ sets: [1, 2, 3] }, { sets: [1] }, { sets: [] }])).toBe(4);
  });
});
