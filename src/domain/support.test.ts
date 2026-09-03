import { describe, expect, test } from 'bun:test';

import { shouldShowSupportCard } from './support';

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
