import { describe, expect, test } from 'bun:test';

import { STALE_WORKOUT_AFTER_MS, shouldPromptStaleWorkout } from './stale-workout';

const START = 1_000_000;
const HOUR = 3_600_000;

describe('shouldPromptStaleWorkout', () => {
  test('not before eight hours, not at exactly eight hours, yes after', () => {
    const base = { startedAt: START, mode: 'live' as const, dismissedAt: null };
    expect(shouldPromptStaleWorkout({ ...base, now: START + 7 * HOUR })).toBe(false);
    expect(shouldPromptStaleWorkout({ ...base, now: START + STALE_WORKOUT_AFTER_MS })).toBe(false);
    expect(shouldPromptStaleWorkout({ ...base, now: START + STALE_WORKOUT_AFTER_MS + 1 })).toBe(true);
  });

  test('never for an edit or a past log', () => {
    const base = { startedAt: START, now: START + 100 * HOUR, dismissedAt: null };
    expect(shouldPromptStaleWorkout({ ...base, mode: 'edit' })).toBe(false);
    expect(shouldPromptStaleWorkout({ ...base, mode: 'past' })).toBe(false);
  });

  test('an answer given during this workout silences it; an older answer does not', () => {
    const base = { startedAt: START, now: START + 9 * HOUR, mode: 'live' as const };
    expect(shouldPromptStaleWorkout({ ...base, dismissedAt: START + 8.5 * HOUR })).toBe(false);
    expect(shouldPromptStaleWorkout({ ...base, dismissedAt: START - HOUR })).toBe(true);
  });
});
