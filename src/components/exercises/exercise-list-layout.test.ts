import { describe, expect, test } from 'bun:test';

import {
  buildExerciseListLayout,
  EXERCISE_HEADER_H,
  EXERCISE_LIST_GAP,
  EXERCISE_ROW_H,
} from './exercise-list-layout';

describe('buildExerciseListLayout', () => {
  test('empty list builds nothing', () => {
    expect(buildExerciseListLayout([])).toEqual([]);
  });

  test('offsets accumulate lengths plus gap in one pass', () => {
    expect(buildExerciseListLayout(['row', 'header', 'row'], 4)).toEqual([
      { length: EXERCISE_ROW_H, offset: 0, index: 0 },
      { length: EXERCISE_HEADER_H, offset: EXERCISE_ROW_H + 4, index: 1 },
      { length: EXERCISE_ROW_H, offset: EXERCISE_ROW_H + 4 + EXERCISE_HEADER_H + 4, index: 2 },
    ]);
  });

  test('index matches the item position', () => {
    const layout = buildExerciseListLayout(['header', 'row', 'row']);
    expect(layout.map((l) => l.index)).toEqual([0, 1, 2]);
  });

  test('default gap is the list gap token', () => {
    const layout = buildExerciseListLayout(['row', 'row']);
    expect(layout[1]!.offset).toBe(EXERCISE_ROW_H + EXERCISE_LIST_GAP);
  });
});
