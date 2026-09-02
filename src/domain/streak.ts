// Weeks, streak and weekly aggregation (spec 06.3 §1, 06.6). Pure.
// A "week" starts on the configured day (Monday by default). All maths in
// LOCAL time.

export type WeekStart = 'monday' | 'sunday' | 'saturday';

const DAY_MS = 86_400_000;

const startDayIndex: Record<WeekStart, number> = { sunday: 0, monday: 1, saturday: 6 };

/** Local midnight of the first day of the week containing `t`. */
export function weekStartOf(t: number | Date, weekStart: WeekStart = 'monday'): Date {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() - startDayIndex[weekStart] + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

/** Stable key "YYYY-MM-DD" of the week start — used to bucket workouts. */
export function weekKey(t: number | Date, weekStart: WeekStart = 'monday'): string {
  const d = weekStartOf(t, weekStart);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addWeeks(weekStartDate: Date, n: number): Date {
  const d = new Date(weekStartDate);
  d.setDate(d.getDate() + 7 * n);
  return d;
}

export interface WeekBucket<T> {
  key: string;
  start: Date;
  items: T[];
}

/**
 * Bucket items by week over the last `weeks` weeks (oldest first), including
 * empty weeks, so that bar charts never skip a column.
 */
export function bucketByWeek<T>(items: T[], getTime: (item: T) => number, weeks: number, now: number = Date.now(), weekStart: WeekStart = 'monday'): WeekBucket<T>[] {
  const current = weekStartOf(now, weekStart);
  const buckets: WeekBucket<T>[] = [];
  const index = new Map<string, WeekBucket<T>>();
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addWeeks(current, -i);
    const b = { key: weekKey(start, weekStart), start, items: [] as T[] };
    buckets.push(b);
    index.set(b.key, b);
  }
  for (const it of items) {
    const b = index.get(weekKey(getTime(it), weekStart));
    if (b) b.items.push(it);
  }
  return buckets;
}

/**
 * Streak = consecutive weeks (ending with the last COMPLETED week, or the
 * current week if the goal is already met) where workouts ≥ weekly goal.
 * The current, unfinished week never breaks the streak.
 */
export function computeStreak(workoutTimes: number[], weeklyGoal: number, now: number = Date.now(), weekStart: WeekStart = 'monday'): number {
  if (weeklyGoal <= 0) return 0;
  const counts = new Map<string, number>();
  for (const t of workoutTimes) {
    const k = weekKey(t, weekStart);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let cursor = weekStartOf(now, weekStart);
  let streak = 0;
  const currentKey = weekKey(cursor, weekStart);
  if ((counts.get(currentKey) ?? 0) >= weeklyGoal) streak++;
  cursor = addWeeks(cursor, -1);
  for (let i = 0; i < 520; i++) {
    if ((counts.get(weekKey(cursor, weekStart)) ?? 0) >= weeklyGoal) streak++;
    else break;
    cursor = addWeeks(cursor, -1);
  }
  return streak;
}

/** "2/4 séances" progression of the current week (spec 02.1). */
export function currentWeekProgress(workoutTimes: number[], weeklyGoal: number, now: number = Date.now(), weekStart: WeekStart = 'monday') {
  const k = weekKey(now, weekStart);
  const done = workoutTimes.filter((t) => weekKey(t, weekStart) === k).length;
  return { done, goal: weeklyGoal, remaining: Math.max(0, weeklyGoal - done) };
}

/** Local calendar day key "YYYY-MM-DD" — for the activity calendar. */
export function dayKey(t: number | Date): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const daysBetween = (a: number, b: number) => Math.round((b - a) / DAY_MS);
