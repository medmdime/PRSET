import { describe, expect, test } from 'bun:test';
import { fillFromPlaceholders, hasLoggableValues, placeholderFor } from './placeholders';

describe('placeholderFor', () => {
  test('previous first for weight', () => {
    expect(placeholderFor('weight', { weightKg: 80 }, { weightKg: 70 } as unknown as import('@/db/schema').WorkoutSet, true)).toBe(70);
  });
  test('target when no previous', () => {
    expect(placeholderFor('weight', { weightKg: 80 }, null, true)).toBe(80);
  });
  test('previous fallback', () => {
    expect(placeholderFor('reps', null, { reps: 8 } as unknown as import('@/db/schema').WorkoutSet, true)).toBe(8);
  });
  test('range uses previous within range', () => {
    expect(placeholderFor('reps', { repsMin: 6, repsMax: 12 }, { reps: 8 } as unknown as import('@/db/schema').WorkoutSet, true)).toBe(8);
  });
  test('range uses min when previous out of range', () => {
    expect(placeholderFor('reps', { repsMin: 8, repsMax: 12 }, { reps: 15 } as unknown as import('@/db/schema').WorkoutSet, true)).toBe(8);
  });
  test('previous ignored when the setting is off', () => {
    expect(placeholderFor('weight', { weightKg: 80 }, { weightKg: 70 } as unknown as import('@/db/schema').WorkoutSet, false)).toBe(80);
    expect(placeholderFor('reps', null, { reps: 8 } as unknown as import('@/db/schema').WorkoutSet, false)).toBeNull();
  });
});

describe('fillFromPlaceholders', () => {
  const previous = { weightKg: 70, reps: 9, durationS: null, distanceM: null } as unknown as import('@/db/schema').WorkoutSet;

  test('an empty set takes the target reps and the previous weight', () => {
    expect(fillFromPlaceholders({ weightKg: null, reps: null }, { weightKg: 60, repsMin: 8, repsMax: 8 }, previous, true)).toEqual({ weightKg: 70, reps: 8 });
  });
  test('typed values are never overwritten', () => {
    expect(fillFromPlaceholders({ weightKg: 62.5, reps: null }, { weightKg: 60, repsMin: 8, repsMax: 8 }, null, true)).toEqual({ reps: 8 });
    expect(fillFromPlaceholders({ weightKg: 62.5, reps: 7 }, { weightKg: 60, repsMin: 8, repsMax: 8 }, previous, true)).toEqual({});
  });
  test('nothing to fall back on gives nothing', () => {
    expect(fillFromPlaceholders({ weightKg: null, reps: null }, null, null, true)).toEqual({});
    expect(fillFromPlaceholders({ weightKg: null, reps: null }, null, previous, false)).toEqual({});
  });
  test('timed and distance targets fill their own fields', () => {
    expect(fillFromPlaceholders({}, { durationS: 60 }, null, true)).toEqual({ durationS: 60 });
    expect(fillFromPlaceholders({}, { distanceM: 5000 }, null, true)).toEqual({ distanceM: 5000 });
  });
});

describe('hasLoggableValues', () => {
  test('repetition-based types need reps', () => {
    for (const type of ['weight_reps', 'reps', 'assisted'] as const) {
      expect(hasLoggableValues({ weightKg: 80, reps: null }, type)).toBe(false);
      expect(hasLoggableValues({ weightKg: null, reps: 8 }, type)).toBe(true);
    }
  });
  test('timed work needs a duration', () => {
    expect(hasLoggableValues({ reps: 8 }, 'duration')).toBe(false);
    expect(hasLoggableValues({ durationS: 45 }, 'duration')).toBe(true);
  });
  test('cardio needs a distance or a duration', () => {
    expect(hasLoggableValues({}, 'cardio')).toBe(false);
    expect(hasLoggableValues({ distanceM: 1000 }, 'cardio')).toBe(true);
    expect(hasLoggableValues({ durationS: 600 }, 'cardio')).toBe(true);
  });
});
