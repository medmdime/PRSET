/** Chart plot geometry from the measured container (spec 11.9; ticket I-012). */

/** Left plot inset in pt (matches the charts' `domainPadding.left`). */
export const CHART_LEFT_INSET = 12;
/** Half of an ~40 pt 11 pt x-axis label ("12/08"): the minimum right inset so the last bar / label stays inside the card. */
export const CHART_LABEL_HALF_WIDTH = 20;
/** Bars are ≤ 60 % of the step (spec 11.9). */
export const CHART_BAR_FILL = 0.6;

export interface ChartLayout {
  /** Usable plot width: container minus the left and right insets. */
  plotWidth: number;
  /** Distance between two adjacent bar centres. */
  step: number;
  /** Bar width derived from the step (spec 11.9: ≤ 60 %). */
  barWidth: number;
  /** Right inset to reserve via `domainPadding.right` (half a label width). */
  rightInset: number;
}

/** Pure layout helper: bar step/width for `n` bars in a `width`-pt container (spec 11.9; I-012). */
export function chartLayout(width: number, n: number): ChartLayout {
  const count = Math.max(1, Math.floor(n));
  const w = Number.isFinite(width) ? Math.max(0, width) : 0;
  const rightInset = CHART_LABEL_HALF_WIDTH;
  const plotWidth = Math.max(0, w - CHART_LEFT_INSET - rightInset);
  const step = plotWidth / count;
  return { plotWidth, step, barWidth: step * CHART_BAR_FILL, rightInset };
}
