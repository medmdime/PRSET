import { describe, expect, test } from 'bun:test';

import { fitScale } from './fit-text';

// A weight cell of a set row: 52 pt wide, 4 pt of padding on each side, 18 pt digits.
const CELL = 44;
const SIZE = 18;

describe('fitScale', () => {
  test('usual values fit as they are', () => {
    for (const value of ['8', '12', '62,5', '100', '—']) expect(fitScale(value, CELL, SIZE)).toBe(1);
  });
  test('a longer value shrinks just enough to fit', () => {
    const scale = fitScale('154,3', CELL, SIZE);
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThan(0.8);
    // At that scale the text is no wider than the cell.
    expect((4 * 0.62 + 0.3) * SIZE * scale).toBeLessThanOrEqual(CELL);
  });
  test('it never shrinks below the floor: the value stays readable', () => {
    expect(fitScale('1234567,89', CELL, SIZE)).toBe(0.7);
    expect(fitScale('1234567,89', CELL, SIZE, 0.5)).toBeGreaterThanOrEqual(0.5);
  });
  test('a larger system font size needs more room', () => {
    expect(fitScale('62,5', CELL, SIZE * 1.3)).toBeLessThan(1);
  });
  test('no width yet (before layout) leaves the text alone', () => {
    expect(fitScale('62,5', 0, SIZE)).toBe(1);
  });
});
