// Home support card visibility (screen spec 09 §U1c, T-091).

const THIRTY_DAYS_MS = 30 * 24 * 3600 * 1000;

export interface SupportCardInput {
  workouts: number;
  supporterSince: number | null;
  dismissedAt: number | null;
  now: number;
}

/** Visible once the app proved useful (≥ 10 workouts), never for supporters, hidden 30 d after dismissal. */
export function shouldShowSupportCard({ workouts, supporterSince, dismissedAt, now }: SupportCardInput): boolean {
  if (supporterSince != null) return false;
  if (workouts < 10) return false;
  if (dismissedAt == null) return true;
  return now - dismissedAt > THIRTY_DAYS_MS;
}

/**
 * Three-stop support slider detent (spec 13, J-005): x in [0, width] maps to
 * 0 (petit) · 1 (moyen) · 2 (grand), split at the quarter points. Out-of-range
 * x clamps; a non-positive width falls back to the middle detent. Carries the
 * `worklet` directive so gesture callbacks can call it on the UI thread.
 */
export function detentFromX(x: number, width: number): 0 | 1 | 2 {
  'worklet';
  if (!(width > 0)) return 1;
  const clamped = Math.min(Math.max(x, 0), width);
  if (clamped < width / 4) return 0;
  if (clamped > (3 * width) / 4) return 2;
  return 1;
}
