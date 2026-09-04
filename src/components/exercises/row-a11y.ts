/**
 * Joins the translated parts of an exercise-row accessibility label.
 * Pure (spec 05 §rows): pass the translated fragments in, get one label out.
 */
export function buildExerciseRowA11y({
  base,
  customSuffix,
  selectedSuffix,
}: {
  /** `t('exercises.rowA11y', …)` — always present. */
  base: string;
  /** `t('exercises.customA11y')` when the exercise is custom, else null. */
  customSuffix?: string | null;
  /** `t('exercises.selectedPosition', …)` when selected, else null. */
  selectedSuffix?: string | null;
}): string {
  return [base, customSuffix, selectedSuffix].filter(Boolean).join(', ');
}
