import { describe, expect, test } from 'bun:test';

import { OVERLAY_FLING_VELOCITY, snapProgress } from '@/domain/overlay';

describe('snapProgress', () => {
  test('slow release settles by position (0.5 rounds to full)', () => {
    expect(snapProgress(0.9, 0)).toBe(1);
    expect(snapProgress(0.5, 0)).toBe(1);
    expect(snapProgress(0.49, 0)).toBe(0);
    expect(snapProgress(0.1, 0)).toBe(0);
  });

  test('a fast upward fling opens full even from near mini', () => {
    expect(snapProgress(0.1, -OVERLAY_FLING_VELOCITY)).toBe(1);
    expect(snapProgress(0.1, -2000)).toBe(1);
  });

  test('a fast downward fling minimises even from near full', () => {
    expect(snapProgress(0.9, OVERLAY_FLING_VELOCITY)).toBe(0);
    expect(snapProgress(0.9, 2000)).toBe(0);
  });

  test('a slow drift below the threshold keeps the position decision', () => {
    expect(snapProgress(0.8, OVERLAY_FLING_VELOCITY - 1)).toBe(1);
    expect(snapProgress(0.2, -(OVERLAY_FLING_VELOCITY - 1))).toBe(0);
  });
});
