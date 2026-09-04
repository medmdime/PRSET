import { periodStart, type Period } from '@/components/charts/period';
import { epley1RM } from '@/domain/calc';
import type { Workout, WorkoutSet } from '@/db/schema';

export interface HistoryEntry {
  workout: Workout;
  sets: WorkoutSet[];
}
export interface LinePoint {
  t: number;
  v: number;
  workoutId: string;
}
export interface BarPoint {
  key: string;
  t: number;
  v: number;
  workoutId: string;
}

/** Keep only the entries inside the period window (`all` = everything). */
export function withinPeriod(entries: HistoryEntry[], period: Period, now: number = Date.now()): HistoryEntry[] {
  const start = periodStart(period, now);
  return start == null ? entries : entries.filter((e) => e.workout.startedAt >= start);
}

/** Highest weight of the workout (any set, warm-ups included). */
export function maxWeightPoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    const v = Math.max(0, ...e.sets.filter((s) => s.completed).map((s) => s.weightKg ?? 0));
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Best Epley 1RM of the workout: working sets ≤ 12 reps only (spec 03.13). */
export function e1rmPoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    let v = 0;
    for (const s of e.sets) {
      if (!s.completed || s.setType === 'W' || !s.weightKg || !s.reps || s.reps > 12) continue;
      const est = epley1RM(s.weightKg, s.reps);
      if (est != null && est > v) v = est;
    }
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Volume of the workout: working sets only, warm-ups excluded (spec 03.13). */
export function volumePoints(entries: HistoryEntry[]): BarPoint[] {
  return entries.map((e) => {
    let v = 0;
    for (const s of e.sets) if (s.completed && s.setType !== 'W') v += (s.weightKg ?? 0) * (s.reps ?? 0);
    return { key: e.workout.id, t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Most reps in one set of the workout. */
export function maxRepsPoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    const v = Math.max(0, ...e.sets.filter((s) => s.completed).map((s) => s.reps ?? 0));
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Longest set duration of the workout (duration measure type). */
export function durationPoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    const v = Math.max(0, ...e.sets.filter((s) => s.completed).map((s) => s.durationS ?? 0));
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Total distance of the workout (cardio measure type). */
export function distancePoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    const v = e.sets.filter((s) => s.completed).reduce((acc, s) => acc + (s.distanceM ?? 0), 0);
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

/** Pace of the workout in min/km: total completed duration over total completed distance (cardio). */
export function pacePoints(entries: HistoryEntry[]): LinePoint[] {
  return entries.map((e) => {
    let distanceM = 0;
    let durationS = 0;
    for (const s of e.sets) {
      if (!s.completed) continue;
      distanceM += s.distanceM ?? 0;
      durationS += s.durationS ?? 0;
    }
    const v = distanceM > 0 ? durationS / 60 / (distanceM / 1000) : 0;
    return { t: e.workout.startedAt, v, workoutId: e.workout.id };
  });
}

export interface ChartHeadline {
  /** The most recent point (right end of the series) — the headline value. */
  current: LinePoint;
  /** The earliest point of the period — the delta baseline. */
  previous: LinePoint;
  /** current − previous, tone by sign. */
  delta: number;
}

/**
 * Headline of a chart card (spec 05.2 §Charts, G-067): history arrives
 * newest-first, so the headline must resolve by timestamp, not array order.
 */
export function chartHeadline(points: LinePoint[]): ChartHeadline | null {
  if (points.length === 0) return null;
  let current = points[0]!;
  let previous = points[0]!;
  for (const p of points) {
    if (p.t > current.t) current = p;
    if (p.t < previous.t) previous = p;
  }
  return { current, previous, delta: current.v - previous.v };
}

/** Chronological (oldest → newest) copy for drawing left-to-right. */
export function oldestFirst<T extends { t: number }>(points: T[]): T[] {
  return [...points].sort((a, b) => a.t - b.t);
}