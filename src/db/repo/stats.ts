// Stats repository — T-054 owns the full dashboard set; T-055 implements the
// two functions the calendar/history pages need (calendarDays, historyByMonth).
// The others still throw until T-054.

import { isNull } from 'drizzle-orm';

import { workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { dayKey } from '@/domain/streak';

export function weeklyStats(_db: AppDb, _opts: { weeks: number; weekStart: import('@/domain/streak').WeekStart; now?: number }): unknown {
  throw new Error('T-054');
}
export function muscleSplit(_db: AppDb, _opts: { since?: number }): unknown {
  throw new Error('T-054');
}

export interface CalendarDay {
  day: string;
  workouts: number;
  volumeKg: number;
}

/** Completed, non-deleted workouts grouped by local day in [from, to] (spec 06.4). */
export function calendarDays(db: AppDb, opts: { from: number; to: number }): CalendarDay[] {
  const rows = db.select().from(workouts).where(isNull(workouts.deletedAt)).all() as (typeof workouts.$inferSelect)[];
  const byDay = new Map<string, { workouts: number; volumeKg: number }>();
  for (const w of rows) {
    if (w.status !== 'completed') continue;
    if (w.startedAt < opts.from || w.startedAt > opts.to) continue;
    const key = dayKey(w.startedAt);
    const cur = byDay.get(key) ?? { workouts: 0, volumeKg: 0 };
    cur.workouts += 1;
    cur.volumeKg += w.volumeKg ?? 0;
    byDay.set(key, cur);
  }
  return [...byDay.entries()]
    .map(([day, v]) => ({ day, workouts: v.workouts, volumeKg: v.volumeKg }))
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

export interface HistoryMonth {
  month: string;
  sessions: number;
  volumeKg: number;
  workouts: (typeof workouts.$inferSelect)[];
}

function monthKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Completed, non-deleted workouts grouped by month, newest month first,
 * paginated by `before` (a startedAt timestamp: only months whose first
 * workout is older are returned). (spec 06.5, T-054 signature)
 */
export function historyByMonth(db: AppDb, opts: { limit?: number; before?: number } = {}): HistoryMonth[] {
  const limit = opts.limit ?? 6;
  let rows = db.select().from(workouts).where(isNull(workouts.deletedAt)).all() as (typeof workouts.$inferSelect)[];
  rows = rows.filter((w) => w.status === 'completed');
  if (opts.before != null) rows = rows.filter((w) => w.startedAt < opts.before!);
  rows.sort((a, b) => b.startedAt - a.startedAt);
  const groups = new Map<string, (typeof workouts.$inferSelect)[]>();
  for (const w of rows) {
    const key = monthKey(w.startedAt);
    const list = groups.get(key);
    if (list) list.push(w);
    else groups.set(key, [w]);
  }
  return [...groups.entries()].slice(0, limit).map(([month, list]) => ({
    month,
    sessions: list.length,
    volumeKg: list.reduce((acc, w) => acc + (w.volumeKg ?? 0), 0),
    workouts: list,
  }));
}

export function totals(db: AppDb): { workouts: number; volumeKg: number; durationS: number } {
  const rows = db.select().from(workouts).where(isNull(workouts.deletedAt)).all() as (typeof workouts.$inferSelect)[];
  const completed = rows.filter((w) => w.status === 'completed');
  const count = completed.length;
  let volume = 0;
  let duration = 0;
  for (const w of completed) {
    volume += w.volumeKg ?? 0;
    if (w.startedAt != null && w.endedAt != null) {
      duration += Math.max(0, Math.round((w.endedAt - w.startedAt) / 1000));
    }
  }
  return { workouts: count, volumeKg: volume, durationS: duration };
}
