import { describe, expect, test } from 'bun:test';
import { placeholderFor } from './placeholders';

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
