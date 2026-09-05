import { describe, expect, test } from 'bun:test';

import { detentFromX, shouldShowSupportCard } from './support';

const DAY = 24 * 3600 * 1000;

describe('shouldShowSupportCard', () => {
  test('hidden under 10 workouts', () => {
    expect(shouldShowSupportCard({ workouts: 9, supporterSince: null, dismissedAt: null, now: 1000 })).toBe(false);
  });

  test('shown at 10 workouts, never dismissed', () => {
    expect(shouldShowSupportCard({ workouts: 10, supporterSince: null, dismissedAt: null, now: 1000 })).toBe(true);
  });

  test('never for supporters', () => {
    expect(shouldShowSupportCard({ workouts: 50, supporterSince: 1000, dismissedAt: null, now: 2000 })).toBe(false);
  });

  test('hidden 30 days after dismissal, shown again after', () => {
    const dismissedAt = 1_000_000;
    expect(shouldShowSupportCard({ workouts: 12, supporterSince: null, dismissedAt, now: dismissedAt + 29 * DAY })).toBe(false);
    expect(shouldShowSupportCard({ workouts: 12, supporterSince: null, dismissedAt, now: dismissedAt + 31 * DAY })).toBe(true);
  });
});

describe('detentFromX', () => {
  const W = 300;
  test('left edge → petit, middle → moyen, right edge → grand', () => {
    expect(detentFromX(0, W)).toBe(0);
    expect(detentFromX(W / 2, W)).toBe(1);
    expect(detentFromX(W, W)).toBe(2);
  });

  test('splits at the quarter points', () => {
    expect(detentFromX(W / 4 - 1, W)).toBe(0);
    expect(detentFromX(W / 4, W)).toBe(1);
    expect(detentFromX((3 * W) / 4, W)).toBe(1);
    expect(detentFromX((3 * W) / 4 + 1, W)).toBe(2);
  });

  test('out-of-range x clamps to the ends', () => {
    expect(detentFromX(-40, W)).toBe(0);
    expect(detentFromX(W + 40, W)).toBe(2);
  });

  test('non-positive width falls back to the middle detent', () => {
    expect(detentFromX(0, 0)).toBe(1);
    expect(detentFromX(50, -10)).toBe(1);
  });
});
