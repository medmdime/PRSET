import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, desc, eq, isNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { workouts, type Workout } from '@/db/schema';
import { dayKey } from '@/domain/streak';

export interface CalendarMonth {
  key: string;
  date: Date;
  count: number;
  volumeKg: number;
  /** dayKey → intensity 0–3 (volume quartiles of the month). */
  days: Record<string, { intensity: number }>;
}

function monthKeyOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function intensityOf(volume: number, quartiles: number[]): number {
  if (volume <= 0) return 0;
  if (volume >= (quartiles[2] ?? 0)) return 3;
  if (volume >= (quartiles[1] ?? 0)) return 2;
  if (volume >= (quartiles[0] ?? 0)) return 1;
  return 0;
}

/**
 * All completed workouts grouped for the calendar (T-055): months from the
 * current one back to the first workout's month, per-day volume quartiles.
 */
export function useCalendarMonths() {
  const { data } = useLiveQuery(
    db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))).orderBy(desc(workouts.startedAt)),
  );
  return useMemo(() => {
    const rows = ((data ?? []) as unknown as Workout[]).filter((w) => w.status === 'completed');
    const byDay = new Map<string, { count: number; volumeKg: number }>();
    for (const w of rows) {
      const key = dayKey(w.startedAt);
      const cur = byDay.get(key) ?? { count: 0, volumeKg: 0 };
      cur.count += 1;
      cur.volumeKg += w.volumeKg ?? 0;
      byDay.set(key, cur);
    }
    const dayToWorkouts = new Map<string, Workout[]>();
    for (const w of rows) {
      const key = dayKey(w.startedAt);
      const list = dayToWorkouts.get(key);
      if (list) list.push(w);
      else dayToWorkouts.set(key, [w]);
    }
    const now = new Date();
    const first = rows.length > 0 ? new Date(rows[rows.length - 1]!.startedAt) : now;
    const months: CalendarMonth[] = [];
    const cursor = new Date(now.getFullYear(), now.getMonth(), 1);
    const stop = new Date(first.getFullYear(), first.getMonth(), 1);
    while (cursor >= stop) {
      const key = monthKeyOf(cursor);
      const prefix = `${key}-`;
      let count = 0;
      let volumeKg = 0;
      const vols: number[] = [];
      for (const [day, v] of byDay) {
        if (day.startsWith(prefix)) {
          count += v.count;
          volumeKg += v.volumeKg;
          vols.push(v.volumeKg);
        }
      }
      vols.sort((a, b) => a - b);
      const q = (p: number) => vols[Math.min(vols.length - 1, Math.floor(p * vols.length))] ?? 0;
      const quartiles = [q(0.25), q(0.5), q(0.75)];
      const days: Record<string, { intensity: number }> = {};
      for (const [day, v] of byDay) {
        if (day.startsWith(prefix)) days[day] = { intensity: intensityOf(v.volumeKg, quartiles) };
      }
      months.push({ key, date: new Date(cursor), count, volumeKg, days });
      cursor.setMonth(cursor.getMonth() - 1);
    }
    return { months, dayToWorkouts, isReady: data !== undefined, hasAny: rows.length > 0 };
  }, [data]);
}
