// Strava backoff (spec 16.4, ticket T-101): 60 → 300 → 1800 → 7200 → 43200,
// `failed` on the 6th failure, 429 pushes to the next day untouched.

import { describe, expect, test } from 'bun:test';

import { nextAttempt, STRAVA_MAX_ATTEMPTS } from './backoff';

const NOW = 1_750_000_000_000;

describe('nextAttempt', () => {
  test('backoff sequence 60 → 300 → 1800 → 7200 → 43200', () => {
    const slots = [60, 300, 1800, 7200, 43200];
    expect(STRAVA_MAX_ATTEMPTS).toBe(5);
    slots.forEach((s, i) => {
      const r = nextAttempt(i + 1, NOW, 'error');
      expect(r.failed).toBe(false);
      expect(r.nextAttemptAt).toBe(NOW + s * 1000);
    });
  });

  test('failed on the 6th failure', () => {
    const r = nextAttempt(6, NOW, 'error');
    expect(r.failed).toBe(true);
    expect(r.nextAttemptAt).toBeNull();
  });

  test('429 keeps attempts unchanged and retries the next day', () => {
    const r = nextAttempt(3, NOW, 'rate_limited');
    expect(r.failed).toBe(false);
    expect(r.nextAttemptAt).toBe(NOW + 86400 * 1000);
  });
});
