import { describe, expect, test } from 'bun:test';

import { isValidExerciseName } from './exercise-name';

describe('isValidExerciseName', () => {
  test('accepts 2–60 trimmed chars', () => {
    expect(isValidExerciseName('Ab')).toBe(true);
    expect(isValidExerciseName('  Développé couché  ')).toBe(true);
    expect(isValidExerciseName('x'.repeat(60))).toBe(true);
  });

  test('rejects empty, 1 char and over 60', () => {
    expect(isValidExerciseName('')).toBe(false);
    expect(isValidExerciseName('  ')).toBe(false);
    expect(isValidExerciseName('A')).toBe(false);
    expect(isValidExerciseName('x'.repeat(61))).toBe(false);
  });
});
