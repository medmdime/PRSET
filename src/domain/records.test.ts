import { describe, expect, test } from 'bun:test';

import type { SetLike } from './calc';
import { buildBests, compareRecordKinds, detectRecords, emptyBests, finalRecords, formatRecordDelta, formatRecordValue, musclesOf, recordSetIndices } from './records';

const set = (weightKg: number, reps: number, setType: SetLike['setType'] = 'N', completed = true): SetLike => ({ weightKg, reps, setType, completed });

describe('buildBests', () => {
  test('folds history into max weight, e1rm, session volume and reps table', () => {
    const b = buildBests([
      { measureType: 'weight_reps', sets: [set(40, 10, 'W'), set(80, 8), set(80, 8), set(80, 7)] },
      { measureType: 'weight_reps', sets: [set(85, 5), set(85, 5), set(70, 12)] },
    ]);
    expect(b.maxWeightKg).toBe(85);
    expect(b.e1rmKg).toBeCloseTo(80 * (1 + 8 / 30), 6); // 101.3 beats 85×5 (99.2)
    expect(b.sessionVolumeKg).toBe(80 * 8 + 80 * 8 + 80 * 7); // 1840 > 85*5*2 + 70*12 = 1690
    expect(b.repsAtWeight['80']).toBe(8);
    expect(b.repsAtWeight['85']).toBe(5);
    expect(b.repsAtWeight['70']).toBe(12);
    expect(b.repsAtWeight['40']).toBeUndefined(); // warm-up ignored
  });

  test('tracks achievedAt and workoutId provenance per best (spec 05.2 d)', () => {
    const b = buildBests([
      { measureType: 'weight_reps', sets: [set(80, 8)], achievedAt: 1000, workoutId: 'w1' },
      { measureType: 'weight_reps', sets: [set(90, 5), set(90, 5)], achievedAt: 2000, workoutId: 'w2' },
    ]);
    expect(b.maxWeightKg).toBe(90);
    expect(b.maxWeightAt).toBe(2000);
    expect(b.maxWeightWorkoutId).toBe('w2');
    expect(b.e1rmWorkoutId).toBe('w2'); // 90×5 (105) beats 80×8 (101.3)
    expect(b.sessionVolumeKg).toBe(900);
    expect(b.sessionVolumeAt).toBe(2000);
    expect(b.sessionVolumeWorkoutId).toBe('w2');
  });

  test('provenance stays null when history carries no workout info', () => {
    const b = buildBests([{ measureType: 'weight_reps', sets: [set(80, 8)] }]);
    expect(b.maxWeightKg).toBe(80);
    expect(b.maxWeightAt).toBeNull();
    expect(b.maxWeightWorkoutId).toBeNull();
    expect(b.e1rmAt).toBeNull();
    expect(b.sessionVolumeWorkoutId).toBeNull();
  });
});

describe('detectRecords (spec 03.4 live detection)', () => {
  const bests = buildBests([{ measureType: 'weight_reps', sets: [set(80, 8), set(80, 8), set(80, 8)] }]);

  test('first workout ever → every kind is a record', () => {
    const hits = detectRecords([set(60, 10)], 'weight_reps', emptyBests());
    expect(hits.map((h) => h.kind).sort()).toEqual(['e1rm', 'max_weight', 'reps_at_weight', 'session_volume']);
    expect(hits.find((h) => h.kind === 'max_weight')?.previous).toBeNull();
  });

  test('heavier set beats max weight and e1rm with correct deltas', () => {
    const hits = detectRecords([set(80, 8), set(82.5, 8)], 'weight_reps', bests);
    const mw = hits.find((h) => h.kind === 'max_weight');
    expect(mw).toEqual({ kind: 'max_weight', value: 82.5, previous: 80, setIndex: 1 });
    const e = hits.find((h) => h.kind === 'e1rm')!;
    expect(e.value).toBeCloseTo(82.5 * (1 + 8 / 30), 6);
    expect(e.previous).toBeCloseTo(80 * (1 + 8 / 30), 6);
    expect(hits.find((h) => h.kind === 'reps_at_weight')).toEqual({ kind: 'reps_at_weight', value: 8, previous: null, weightKg: 82.5, setIndex: 1 });
  });

  test('same weight, more reps → reps_at_weight and e1rm, not max_weight', () => {
    const hits = detectRecords([set(80, 9)], 'weight_reps', bests);
    expect(hits.map((h) => h.kind)).not.toContain('max_weight');
    expect(hits.find((h) => h.kind === 'reps_at_weight')).toMatchObject({ value: 9, previous: 8, weightKg: 80 });
    expect(hits.find((h) => h.kind === 'e1rm')).toBeTruthy();
  });

  test('warm-ups and unvalidated sets never create records', () => {
    expect(detectRecords([set(100, 5, 'W'), set(100, 5, 'N', false)], 'weight_reps', bests)).toEqual([]);
  });

  test('within one workout a later, smaller set is not a record; only the last best is kept', () => {
    const hits = detectRecords([set(85, 5), set(90, 3), set(85, 5)], 'weight_reps', bests);
    const mws = hits.filter((h) => h.kind === 'max_weight');
    expect(mws.map((h) => h.value)).toEqual([85, 90]);
    const final = finalRecords(hits).find((h) => h.kind === 'max_weight');
    expect(final?.value).toBe(90);
    expect(recordSetIndices(hits).has(2)).toBe(false);
  });

  test('session volume compares the whole workout', () => {
    const hits = detectRecords([set(80, 8), set(80, 8), set(80, 8), set(80, 1)], 'weight_reps', bests);
    expect(hits.find((h) => h.kind === 'session_volume')).toMatchObject({ value: 2000, previous: 1920 });
  });

  test('duration and cardio exercises produce no records in V1', () => {
    expect(detectRecords([{ setType: 'N', completed: true, weightKg: null, reps: null, durationS: 120 }], 'duration', emptyBests())).toEqual([]);
  });
});

describe('compareRecordKinds (spec 03 §3.11 hero order)', () => {
  test('sorts e1rm > max_weight > reps_at_weight > session_volume', () => {
    const kinds = [{ kind: 'session_volume' }, { kind: 'reps_at_weight' }, { kind: 'max_weight' }, { kind: 'e1rm' }];
    expect([...kinds].sort(compareRecordKinds).map((r) => r.kind)).toEqual(['e1rm', 'max_weight', 'reps_at_weight', 'session_volume']);
  });

  test('unknown kinds sort last', () => {
    expect(compareRecordKinds({ kind: 'nope' }, { kind: 'session_volume' })).toBeGreaterThan(0);
  });
});

describe('formatRecordValue (spec 03 §3.10b)', () => {
  test('weight kinds render in the user unit with fr decimals', () => {
    expect(formatRecordValue('max_weight', 102.5, 'kg')).toBe('102,5 kg');
    expect(formatRecordValue('e1rm', 100, 'kg')).toBe('100 kg');
    expect(formatRecordValue('session_volume', 840, 'kg')).toBe('840 kg');
  });

  test('reps_at_weight renders a rep count', () => {
    expect(formatRecordValue('reps_at_weight', 1, 'kg')).toBe('1 rep');
    expect(formatRecordValue('reps_at_weight', 12, 'kg')).toBe('12 reps');
  });
});

describe('formatRecordDelta (spec 03 §3.10b)', () => {
  test('null previous (first record) → no delta', () => {
    expect(formatRecordDelta('max_weight', 100, null, 'kg')).toBeNull();
  });

  test('weight kinds render the kg improvement', () => {
    expect(formatRecordDelta('max_weight', 102.5, 100, 'kg')).toBe('2,5 kg');
  });

  test('reps_at_weight renders the rep improvement', () => {
    expect(formatRecordDelta('reps_at_weight', 9, 8, 'kg')).toBe('1 rep');
    expect(formatRecordDelta('reps_at_weight', 12, 9, 'kg')).toBe('3 reps');
  });
});

describe('musclesOf (spec 03 §3.10b)', () => {
  test('dedupes primaries and demotes secondary already primary', () => {
    const out = musclesOf([
      { primaryMuscle: 'pectoraux', secondaryMuscles: ['triceps', 'epaules'] },
      { primaryMuscle: 'triceps', secondaryMuscles: ['pectoraux'] },
    ]);
    expect(out.primary).toEqual(['pectoraux', 'triceps']);
    expect(out.secondary).toEqual(['epaules']);
  });
});
