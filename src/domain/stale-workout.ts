// A workout left open for hours is almost always a forgotten one (spec 03
// "8 h auto-finish prompt"). Pure rule: the screen only presents the sheet.

/** A live workout older than this is asked about once. */
export const STALE_WORKOUT_AFTER_MS = 8 * 60 * 60 * 1000;

export interface StaleWorkoutInput {
  /** When the workout started (ms since epoch). */
  startedAt: number;
  /** Current time (ms since epoch). */
  now: number;
  /** `live` is the only mode with a running chrono; edits and past logs are old by design. */
  mode: 'live' | 'edit' | 'past';
  /** When the user last answered "I am still training" (ms), or null. */
  dismissedAt: number | null;
}

/**
 * True when the "are you still training?" sheet must be shown: a live workout
 * started more than eight hours ago, and the user has not already answered for
 * this workout (an answer given before the workout started belongs to an
 * earlier one).
 */
export function shouldPromptStaleWorkout({ startedAt, now, mode, dismissedAt }: StaleWorkoutInput): boolean {
  if (mode !== 'live') return false;
  if (dismissedAt != null && dismissedAt > startedAt) return false;
  return now - startedAt > STALE_WORKOUT_AFTER_MS;
}
