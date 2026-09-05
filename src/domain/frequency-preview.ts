// Frequency preview bars (onboarding step 4, board §0.8). Pure.

/** Number of day columns in the preview week (lun → dim). */
export const PREVIEW_DAYS = 7;

/** Weekly goal bounds (onboarding step 4: 1–7, required). */
export const WEEKLY_GOAL_MIN = 1;
export const WEEKLY_GOAL_MAX = 7;

/**
 * Which of the 7 preview day bars are filled for a weekly goal (spec 01 §0.8).
 * The first N entries are true for a goal of N, the rest false.
 */
export function previewBars(goal: number): boolean[] {
  const n = Math.min(WEEKLY_GOAL_MAX, Math.max(0, Math.floor(goal)));
  return Array.from({ length: PREVIEW_DAYS }, (_, i) => i < n);
}
