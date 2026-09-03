import { describe, expect, test } from 'bun:test';

import { nextValue } from './stepper-math';

describe('nextValue', () => {
  test('adds step', () => {
    expect(nextValue(5, 1)).toBe(6);
    expect(nextValue(5, -1)).toBe(4);
  });
  test('clamps to min/max', () => {
    expect(nextValue(0, -1, 0, 10)).toBe(0);
    expect(nextValue(10, 1, 0, 10)).toBe(10);
    expect(nextValue(9, 2.5, 5, 10)).toBe(10);
  });
  test('fractional steps', () => {
    expect(nextValue(20, 2.5, 5, 30)).toBe(22.5);
  });
});
