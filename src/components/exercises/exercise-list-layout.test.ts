import { describe, expect, test } from 'bun:test';

import { EXERCISE_HEADER_H, EXERCISE_LIST_GAP, EXERCISE_ROW_H, exerciseCellHeight } from './exercise-list-layout';

describe('exerciseCellHeight', () => {
  test('a row cell is the row plus the list gap', () => {
    expect(exerciseCellHeight('row')).toBe(EXERCISE_ROW_H + EXERCISE_LIST_GAP);
  });

  test('a letter cell is the header plus the list gap', () => {
    expect(exerciseCellHeight('header')).toBe(EXERCISE_HEADER_H + EXERCISE_LIST_GAP);
  });

  test('the gap can be overridden', () => {
    expect(exerciseCellHeight('row', 8)).toBe(EXERCISE_ROW_H + 8);
  });
});
