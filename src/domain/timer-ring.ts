export function platesRemaining(elapsedS: number, totalS: number): number {
  if (totalS <= 0) return 0;
  const clampedElapsed = Math.max(0, Math.min(elapsedS, totalS));
  const removed = Math.floor((clampedElapsed / totalS) * 5);
  return Math.max(0, Math.min(5, 5 - removed));
}

export function progress(elapsedS: number, totalS: number): number {
  if (totalS <= 0) return 0;
  return Math.max(0, Math.min(1, elapsedS / totalS));
}

/** A rest never ends sooner than this from the moment it is shortened (spec 13.5). */
export const REST_MIN_S = 15;
/** Longest rest, and longest time left, a timer can hold (spec 13.5). */
export const REST_MAX_S = 600;

/** The two numbers a running rest is made of: when it ends (ms since epoch) and how long it is in all (s). */
export interface RestClock {
  endsAt: number;
  totalS: number;
}

/** Seconds left as the label shows them: rounded up, never negative. */
export function remainingSeconds(endsAt: number, nowMs: number): number {
  return Math.max(0, Math.ceil((endsAt - nowMs) / 1000));
}

/** Share of the rest that is left, 1 → 0. The ring is drawn from it. */
export function remainingFraction(endsAt: number, totalS: number, nowMs: number): number {
  if (totalS <= 0) return 0;
  return Math.max(0, Math.min(1, (endsAt - nowMs) / 1000 / totalS));
}

/**
 * A running rest moved by `deltaS` seconds at `nowMs`. What has elapsed stays
 * elapsed: the total grows or shrinks with the time left, so the ring keeps
 * its place and only its speed changes.
 *
 * Shortening stops at `REST_MIN_S` left; a rest that already has less is left
 * as it is (it is never lengthened by a "−"). Lengthening stops at `REST_MAX_S` left.
 */
export function adjustRest(clock: RestClock, deltaS: number, nowMs: number): RestClock {
  const remaining = Math.max(0, (clock.endsAt - nowMs) / 1000);
  const moved = remaining + deltaS;
  const next = deltaS < 0 ? Math.max(Math.min(remaining, REST_MIN_S), moved) : Math.max(remaining, Math.min(REST_MAX_S, moved));
  if (next === remaining) return clock;
  const elapsed = Math.max(0, clock.totalS - remaining);
  const totalS = Math.max(next, Math.min(REST_MAX_S, elapsed + next), REST_MIN_S);
  return { endsAt: nowMs + next * 1000, totalS };
}
