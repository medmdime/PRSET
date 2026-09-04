import { subMonths } from 'date-fns';

import { weekStartOf } from '@/domain/streak';

export type Period = '1M' | '8S' | '3M' | '6M' | '1A' | 'all';
export const PERIODS: Period[] = ['1M', '8S', '3M', '6M', '1A', 'all'];

const DAY_MS = 86_400_000;

/** Local start (ms) of the window for a period; `null` for 'all' (spec 06.3). */
export function periodStart(period: Period, now: number = Date.now()): number | null {
  if (period === 'all') return null;
  if (period === '1M') return now - 30 * DAY_MS;
  if (period === '8S') return weekStartOf(now).getTime() - 8 * 7 * DAY_MS;
  if (period === '3M') return subMonths(new Date(now), 3).getTime();
  if (period === '6M') return subMonths(new Date(now), 6).getTime();
  if (period === '1A') return subMonths(new Date(now), 12).getTime();
  return null;
}

/** i18n key of a period's short label (`periods.<p>`). */
export function periodLabel(p: Period): string {
  return `periods.${p}`;
}

/** Sparse x indices (start / middle / end), at most `max` (spec 11.9 « axe X clairsemé »). */
export function xTicks(points: readonly unknown[], max = 3): number[] {
  if (points.length <= max) return points.map((_, i) => i);
  const step = (points.length - 1) / (max - 1);
  const out: number[] = [];
  for (let i = 0; i < max; i++) out.push(Math.round(i * step));
  return out;
}