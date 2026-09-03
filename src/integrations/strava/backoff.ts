// Strava publish backoff (spec 16.4). Pure: no RN imports.
// 1 min · 5 · 30 · 2 h · 12 h, then `failed` after the 5th attempt.
// HTTP 429 never counts as an attempt — the row is pushed to the next day.

/** Backoff slots in seconds, indexed by (attempts − 1) after the failure. */
export const STRAVA_BACKOFF_S = [60, 300, 1800, 7200, 43200] as const;

/** Attempts are abandoned after this many failures (spec 16.4). */
export const STRAVA_MAX_ATTEMPTS = STRAVA_BACKOFF_S.length;

/** 429 delay in seconds: republish is retried the next day. */
export const STRAVA_RATE_LIMIT_DELAY_S = 86400;

export type StravaAttemptStatus = 'error' | 'rate_limited';

/**
 * Compute the next slot after a failed publish. `attempts` is the failure
 * count INCLUDING the failure that just happened (1-based). (spec §16.4)
 */
export function nextAttempt(
  attempts: number,
  nowMs: number,
  status: StravaAttemptStatus,
): { nextAttemptAt: number | null; failed: boolean } {
  if (status === 'rate_limited') {
    return { nextAttemptAt: nowMs + STRAVA_RATE_LIMIT_DELAY_S * 1000, failed: false };
  }
  if (attempts > STRAVA_MAX_ATTEMPTS) return { nextAttemptAt: null, failed: true };
  const slot = STRAVA_BACKOFF_S[Math.max(0, attempts - 1)]!;
  return { nextAttemptAt: nowMs + slot * 1000, failed: false };
}
