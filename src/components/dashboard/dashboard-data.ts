// Pure dashboard queries (T-054). No React Native imports — tested in bun.
// The hook in `useDashboardData.ts` calls `computeDashboardData` and subscribes to the db.

import { getCatalogExercise } from '@/catalog/index';
import { formatNumber } from '@/domain/calc';
import type { Muscle } from '@/domain/enums';
import { type WeekStart } from '@/domain/streak';
import { listCustomExercises } from '@/db/repo/exercises';
import { recentRecords } from '@/db/repo/records';
import {
  muscleSplit,
  weeklyStats,
  weightSeries,
  type MuscleSplit,
  type WeekStat,
} from '@/db/repo/stats';
import { workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';
import type { PersonalRecord } from '@/db/schema';
import type { DashboardPeriod } from '@/store/settings';
import { isNull } from 'drizzle-orm';

import { periodWeeksFor } from './cards';

export interface HeatWeek {
  key: string;
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  /** Sessions in the week — drives `t('dashboard.tooltip.day', { count … })` in `CalendarCard`. */
  count: number;
  /** Working-set volume (kg) in the week — drives the tooltip's `{{volume}}`. */
  volumeKg: number;
  /** Week bucket start (ms) — drives the tooltip's `{{date}}`. */
  start: number;
}

export interface DashboardData {
  /** Period window start (ms), `null` for 'all'. */
  since: number | null;
  /** Weekly buckets driving every bar card (length = period weeks, or since first workout). */
  weeks: WeekStat[];
  /** Sessions per week over the window. */
  average: number;
  /** Muscle split over the window. */
  split: MuscleSplit;
  /** Last 20 weeks for the assiduity heatmap. */
  heatWeeks: HeatWeek[];
  /** 10 latest records. */
  records: PersonalRecord[];
  /** Weight points oldest-first over the window. */
  weight: { t: number; v: number }[];
}

/** Resolve any exercise id to its primary muscle (catalogue first, then custom rows). */
export function buildMuscleOf(db: AppDb): (exerciseId: string) => Muscle | null {
  const custom = listCustomExercises(db, { includeArchived: true });
  const byId = new Map(custom.map((c) => [c.id, c.primaryMuscle as Muscle]));
  return (id: string) => {
    const cat = getCatalogExercise(id);
    if (cat) return cat.m as Muscle;
    return byId.get(id) ?? null;
  };
}

/** Oldest completed workout start, for the 'all' period window. */
function firstWorkoutStart(db: AppDb): number | null {
  const rows = db.select().from(workouts).where(isNull(workouts.deletedAt)).all() as (typeof workouts.$inferSelect)[];
  const completed = rows.filter((w) => w.status === 'completed');
  if (completed.length === 0) return null;
  return Math.min(...completed.map((w) => w.startedAt));
}

function levelForSessions(sessions: number): 0 | 1 | 2 | 3 | 4 {
  if (sessions <= 0) return 0;
  if (sessions === 1) return 1;
  if (sessions === 2) return 2;
  if (sessions === 3) return 3;
  return 4;
}

export function computeDashboardData(
  db: AppDb,
  opts: { period: DashboardPeriod; weekStart: WeekStart; now?: number },
): DashboardData {
  const now = opts.now ?? Date.now();
  const muscleOf = buildMuscleOf(db);
  const periodWeeks = periodWeeksFor(opts.period);

  let since: number | null = null;
  let weeks: WeekStat[];
  if (periodWeeks == null) {
    const first = firstWorkoutStart(db);
    since = first;
    const spanWeeks = first == null ? 8 : Math.max(1, Math.ceil((now - first) / (7 * 86_400_000)) + 1);
    weeks = weeklyStats(db, { weeks: Math.min(spanWeeks, 520), weekStart: opts.weekStart, now });
  } else {
    weeks = weeklyStats(db, { weeks: periodWeeks, weekStart: opts.weekStart, now });
    since = weeks[0]?.start ?? null;
  }

  const sessions = weeks.reduce((s, w) => s + w.sessions, 0);
  const average = weeks.length > 0 ? sessions / weeks.length : 0;
  const split = muscleSplit(db, { since: since ?? undefined, muscleOf });

  // Assiduity: last 20 weeks with real session counts + working-set volume,
  // so CalendarCard can label each cell with dashboard.tooltip.day.
  const stats20 = weeklyStats(db, { weeks: 20, weekStart: opts.weekStart, now });
  const heatWeeks: HeatWeek[] = stats20.map((w) => ({
    key: w.key,
    level: levelForSessions(w.sessions),
    label: `${w.key} · ${w.sessions}`,
    count: w.sessions,
    volumeKg: w.volumeKg,
    start: w.start,
  }));

  const records = recentRecords(db, 10);
  const weight = weightSeries(db, { since: since ?? undefined });

  return { since, weeks, average, split, heatWeeks, records, weight };
}

/** « Moyenne : 3,8 / semaine » value with one French decimal (criterion: « 3,4 »). */
export function formatSessionsAverage(average: number, locale: 'fr' | 'en' = 'fr'): string {
  return formatNumber(average, locale, 1);
}

/** Donut slice percentages (rounded, largest-remainder so they sum to exactly 100). */
export function groupPercents(byGroup: Record<string, number>): { key: string; value: number; pct: number }[] {
  const entries = Object.entries(byGroup).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (total <= 0) return [];
  const raw = entries.map(([key, value]) => ({ key, value, exact: (value / total) * 100 }));
  const floors = raw.map((r) => ({ ...r, pct: Math.floor(r.exact), rem: r.exact - Math.floor(r.exact) }));
  let rest = 100 - floors.reduce((s, f) => s + f.pct, 0);
  floors.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < floors.length && rest > 0; i++, rest--) floors[i]!.pct += 1;
  return floors.map(({ key, value, pct }) => ({ key, value, pct }));
}
