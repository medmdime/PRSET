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
