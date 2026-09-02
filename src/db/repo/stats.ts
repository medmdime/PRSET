// Stats repository — T-054 real implementation. In T-003 only totals is implemented.
// The other functions throw until T-054.

import { eq, isNull } from 'drizzle-orm';

import { workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';

export function weeklyStats(_db: AppDb, _opts: { weeks: number; weekStart: import('@/domain/streak').WeekStart; now?: number }): unknown {
  throw new Error('T-054');
}
export function muscleSplit(_db: AppDb, _opts: { since?: number }): unknown {
  throw new Error('T-054');
}
export function calendarDays(_db: AppDb, _opts: { from: number; to: number }): unknown {
  throw new Error('T-054');
}
export function historyByMonth(_db: AppDb, _opts: { limit?: number; before?: number }): unknown {
  throw new Error('T-054');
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
