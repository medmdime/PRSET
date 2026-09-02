import { describe, expect, test } from 'bun:test';
import { placeholderFor } from './placeholders';

describe('placeholderFor', () => {
  test('target first', () => {
    expect(placeholderFor('weight', { weightKg: 80 }, { weightKg: 70 } as unknown as import('@/db/schema').WorkoutSet)).toBe(80);
  });
  test('previous fallback', () => {
    expect(placeholderFor('reps', null, { reps: 8 } as unknown as import('@/db/schema').WorkoutSet)).toBe(8);
  });
  test('range not committed', () => {
    expect(placeholderFor('reps', { repsMin: 6, repsMax: 12 }, { reps: 8 } as unknown as import('@/db/schema').WorkoutSet)).toBe(8);
  });
});
