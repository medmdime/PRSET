import { describe, expect, test } from 'bun:test';

import { PREVIEW_DAYS, previewBars } from './frequency-preview';

describe('previewBars', () => {
  test('returns 7 entries with the first N filled for a goal of N', () => {
    expect(previewBars(3)).toEqual([true, true, true, false, false, false, false]);
    expect(previewBars(1)).toEqual([true, false, false, false, false, false, false]);
    expect(previewBars(7)).toEqual([true, true, true, true, true, true, true]);
  });

  test('clamps out-of-range goals', () => {
    expect(previewBars(0)).toEqual([false, false, false, false, false, false, false]);
    expect(previewBars(9)).toEqual([true, true, true, true, true, true, true]);
    expect(previewBars(2.9)).toEqual([true, true, false, false, false, false, false]);
  });

  test('always returns PREVIEW_DAYS entries', () => {
    for (const goal of [1, 4, 7]) expect(previewBars(goal)).toHaveLength(PREVIEW_DAYS);
  });
});
