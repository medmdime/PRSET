/** Chart plot geometry from the measured container (spec 11.9; ticket I-012). */

/** Left plot inset in pt (matches the charts' `domainPadding.left`). */
export const CHART_LEFT_INSET = 12;
/** Half of an ~40 pt 11 pt x-axis label ("12/08"): the minimum right inset so the last bar / label stays inside the card. */
export const CHART_LABEL_HALF_WIDTH = 20;
/** Bars are ≤ 60 % of the step (spec 11.9). */
export const CHART_BAR_FILL = 0.6;
/** Minimum gap between two x-axis labels so they never overlap (K-012). */
export const CHART_LABEL_MIN_GAP = 56;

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

/** Sparse x-axis indexes: at most one label per `minGap` pt, always first + last, evenly spaced (K-012; spec 11.9 « axe X clairsemé »). */
export function pickLabelIndexes(n: number, width: number, minGap = CHART_LABEL_MIN_GAP): number[] {
  const count = Math.floor(n);
  if (!Number.isFinite(count) || count <= 0) return [];
  if (count === 1) return [0];
  const w = Number.isFinite(width) ? width : 0;
  const gap = Number.isFinite(minGap) && minGap > 0 ? minGap : CHART_LABEL_MIN_GAP;
  const maxLabels = Math.max(1, Math.floor(w / gap));
  if (maxLabels <= 1) return [0];
  if (maxLabels >= count) return Array.from({ length: count }, (_, i) => i);
  const step = (count - 1) / (maxLabels - 1);
  const out: number[] = [];
  for (let i = 0; i < maxLabels; i++) {
    const idx = Math.round(i * step);
    if (out[out.length - 1] !== idx) out.push(idx);
  }
  if (out[out.length - 1] !== count - 1) out[out.length - 1] = count - 1;
  return out;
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
