import { format } from 'date-fns';

import type { WeekBucket } from '@/domain/streak';

export interface WeekBarDatum {
  key: string;
  label: string;
  v: number;
}

/** Bucketed weeks → bar chart data, one column per week, count = items (spec 06.3 §1). */
export function toWeekBars(buckets: WeekBucket<unknown>[]): WeekBarDatum[] {
  return buckets.map((b) => ({ key: b.key, label: format(b.start, 'dd/MM'), v: b.items.length }));
}

/**
 * Centred moving average over `window` points (default 7, spec 06.3 §8 "MA7").
 * Output keeps the input order and timestamps; edges average the available window.
 */
export function movingAverage<T extends { t: number; v: number }>(points: T[], window = 7): { t: number; v: number }[] {
  const half = Math.floor(window / 2);
  return points.map((p, i) => {
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - half); j <= Math.min(points.length - 1, i + half); j++) {
      const pt = points[j];
      if (pt === undefined) continue;
      sum += pt.v;
      n++;
    }
    return { t: p.t, v: n === 0 ? 0 : sum / n };
  });
}

/** Blank out consecutive identical tick labels, keeping the first of each run (F-011 §3). */
export function dedupeLabels<T>(values: readonly T[], label: (v: T) => string): string[] {
  const out: string[] = [];
  let last = '';
  for (const v of values) {
    const l = label(v);
    out.push(l === last ? '' : l);
    if (l !== '') last = l;
  }
  return out;
}

/**
 * Data-driven y-domain for line/area charts (G-069): `[min − pad, max + pad]`
 * over the visible series values (plus the goal line when present), where
 * `pad` is 5 % of the range and at least one unit — so a weight curve never
 * renders as a flat band pinned at a zero baseline. Bar charts keep zero.
 */
export function lineYDomain(values: readonly number[], goal?: number): [number, number] {
  const all = goal != null ? [...values, goal] : [...values];
  if (all.length === 0) return [0, 1];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pad = Math.max((max - min) * 0.05, 1);
  return [min - pad, max + pad];
}