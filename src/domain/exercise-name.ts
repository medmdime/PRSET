// Custom exercise name rules (spec 05 §Editor): 2–60 chars after trimming.

/** True when the trimmed name is 2–60 chars (spec 05 §Editor). */
export function isValidExerciseName(raw: string): boolean {
  const n = raw.trim().length;
  return n >= 2 && n <= 60;
}
