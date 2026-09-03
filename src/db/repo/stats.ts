// Stats repository (spec 06.3, 03.13, 07.3). Pure reads over completed workouts.
// Only `status = 'completed'` and `deleted_at IS NULL` workouts count.
// Volume/reps = working sets only: `completed` and `set_type != 'W'` (spec 03.13).

import { isNull } from 'drizzle-orm';

import { isWorkingSet, setVolumeKg } from '@/domain/calc';
import type { Muscle } from '@/domain/enums';
import { MUSCLE_GROUPS } from '@/domain/enums';
import { bucketByWeek, dayKey, weekKey, type WeekStart } from '@/domain/streak';
import { measureTypeOf } from '@/db/repo/exercises';
import { listMeasurements } from '@/db/repo/measurements';
import { workoutExercises, workoutSets, workouts, type Workout } from '@/db/schema';
import type { AppDb } from '@/db/types';

export type MuscleGroup = (typeof MUSCLE_GROUPS)[Muscle];

export interface WeekStat {
  key: string;
  start: number;
  sessions: number;
  durationS: number;
  volumeKg: number;
  reps: number;
}

type SetRow = typeof workoutSets.$inferSelect;
type ExerciseRow = typeof workoutExercises.$inferSelect;
type WorkoutRow = typeof workouts.$inferSelect;

function completedWorkouts(db: AppDb, since?: number): WorkoutRow[] {
  const rows = db.select().from(workouts).where(isNull(workouts.deletedAt)).all() as WorkoutRow[];
  return rows.filter(
    (w) => w.status === 'completed' && w.deletedAt == null && (since == null || w.startedAt >= since),
  );
}

interface WorkingSetInfo {
  workoutId: string;
  startedAt: number;
  exerciseId: string;
  weightKg: number | null;
  reps: number | null;
}

/** All working sets of completed, non-deleted workouts (optionally since). One join-free scan, grouped in JS. */
function workingSets(db: AppDb, since?: number): WorkingSetInfo[] {
  const wRows = completedWorkouts(db, since);
  const byId = new Map(wRows.map((w) => [w.id, w]));
  if (byId.size === 0) return [];
  const exRows = db.select().from(workoutExercises).where(isNull(workoutExercises.deletedAt)).all() as ExerciseRow[];
  const exById = new Map(exRows.filter((e) => byId.has(e.workoutId)).map((e) => [e.id, e]));
  if (exById.size === 0) return [];
  const setRows = db.select().from(workoutSets).where(isNull(workoutSets.deletedAt)).all() as SetRow[];
  const out: WorkingSetInfo[] = [];
  for (const s of setRows) {
    const we = exById.get(s.workoutExerciseId);
    if (!we) continue;
    const w = byId.get(we.workoutId);
    if (!w) continue;
    if (!isWorkingSet({ setType: s.setType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps })) continue;
    out.push({ workoutId: w.id, startedAt: w.startedAt, exerciseId: we.exerciseId, weightKg: s.weightKg, reps: s.reps });
  }
  return out;
}

function volumeOf(db: AppDb, sets: Pick<WorkingSetInfo, 'exerciseId' | 'weightKg' | 'reps'>[]): number {
  const mtCache = new Map<string, ReturnType<typeof measureTypeOf>>();
  let total = 0;
  for (const s of sets) {
    let mt = mtCache.get(s.exerciseId);
    if (!mt) {
      mt = measureTypeOf(db, s.exerciseId);
      mtCache.set(s.exerciseId, mt);
    }
    total += setVolumeKg({ setType: 'N', completed: true, weightKg: s.weightKg, reps: s.reps }, mt);
  }
  return total;
}

/** Per-week sessions/duration/volume/reps over the last `weeks` weeks (oldest first). */
export function weeklyStats(
  db: AppDb,
  opts: { weeks: number; weekStart: WeekStart; now?: number },
): WeekStat[] {
  const now = opts.now ?? Date.now();
  const wRows = completedWorkouts(db);
  const buckets = bucketByWeek(wRows, (w) => w.startedAt, opts.weeks, now, opts.weekStart);
  const sets = workingSets(db);
  const volByWorkout = new Map<string, number>();
  const repsByWorkout = new Map<string, number>();
  const mtCache = new Map<string, ReturnType<typeof measureTypeOf>>();
  for (const s of sets) {
    let mt = mtCache.get(s.exerciseId);
    if (!mt) {
      mt = measureTypeOf(db, s.exerciseId);
      mtCache.set(s.exerciseId, mt);
    }
    const v = setVolumeKg({ setType: 'N', completed: true, weightKg: s.weightKg, reps: s.reps }, mt);
    volByWorkout.set(s.workoutId, (volByWorkout.get(s.workoutId) ?? 0) + v);
    repsByWorkout.set(s.workoutId, (repsByWorkout.get(s.workoutId) ?? 0) + (s.reps ?? 0));
  }
  return buckets.map((b) => {
    let durationS = 0;
    let volumeKg = 0;
    let reps = 0;
    for (const w of b.items) {
      if (w.startedAt != null && w.endedAt != null) durationS += Math.max(0, Math.round((w.endedAt - w.startedAt) / 1000));
      volumeKg += volByWorkout.get(w.id) ?? 0;
      reps += repsByWorkout.get(w.id) ?? 0;
    }
    return { key: weekKey(b.start, opts.weekStart), start: b.start.getTime(), sessions: b.items.length, durationS, volumeKg, reps };
  });
}

export interface MuscleSplit {
  byMuscle: Record<Muscle, number>;
  byGroup: Record<MuscleGroup, number>;
  total: number;
}

const zeroMuscles = (): Record<Muscle, number> => ({
  pectoraux: 0,
  dos: 0,
  trapezes: 0,
  lombaires: 0,
  epaules: 0,
  biceps: 0,
  triceps: 0,
  avant_bras: 0,
  abdominaux: 0,
  quadriceps: 0,
  ischio_jambiers: 0,
  fessiers: 0,
  mollets: 0,
  adducteurs_abducteurs: 0,
  cardio: 0,
  corps_entier: 0,
});

/** Working-set counts per muscle (via `muscleOf`) and per donut group (spec 06.3 §5). */
export function muscleSplit(
  db: AppDb,
  opts: { since?: number; muscleOf: (exerciseId: string) => Muscle | null },
): MuscleSplit {
  const sets = workingSets(db, opts.since);
  const byMuscle = zeroMuscles();
  const byGroup: Record<MuscleGroup, number> = {
    pectoraux: 0,
    dos: 0,
    epaules: 0,
    bras: 0,
    jambes: 0,
    abdos: 0,
    autre: 0,
  };
  let total = 0;
  for (const s of sets) {
    const m = opts.muscleOf(s.exerciseId);
    if (!m) continue;
    byMuscle[m] += 1;
    byGroup[MUSCLE_GROUPS[m]] += 1;
    total += 1;
  }
  return { byMuscle, byGroup, total };
}

/** Top exercises of one muscle by working-set count (for the silhouette sheet). */
export function topExercisesForMuscle(
  db: AppDb,
  opts: { since?: number; muscleOf: (exerciseId: string) => Muscle | null; muscle: Muscle; limit?: number },
): { exerciseId: string; sets: number }[] {
  const sets = workingSets(db, opts.since);
  const counts = new Map<string, number>();
  for (const s of sets) {
    if (opts.muscleOf(s.exerciseId) !== opts.muscle) continue;
    counts.set(s.exerciseId, (counts.get(s.exerciseId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([exerciseId, count]) => ({ exerciseId, sets: count }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, opts.limit ?? 3);
}

export interface CalendarDay {
  day: string;
  workouts: number;
  volumeKg: number;
}

/** Per-day workout counts + working-set volume over [from, to] (inclusive). */
export function calendarDays(db: AppDb, opts: { from: number; to: number }): CalendarDay[] {
  const wRows = completedWorkouts(db).filter((w) => w.startedAt >= opts.from && w.startedAt <= opts.to);
  const sets = workingSets(db);
  // Volumes need measure types; recompute per workout with the cache helper.
  const byWorkoutSets = new Map<string, Pick<WorkingSetInfo, 'exerciseId' | 'weightKg' | 'reps'>[]>();
  for (const s of sets) {
    const arr = byWorkoutSets.get(s.workoutId) ?? [];
    arr.push(s);
    byWorkoutSets.set(s.workoutId, arr);
  }
  const volCache = new Map<string, number>();
  for (const [wid, arr] of byWorkoutSets) volCache.set(wid, volumeOf(db, arr));

  const byDay = new Map<string, { workouts: number; volumeKg: number }>();
  for (const w of wRows) {
    const day = dayKey(w.startedAt);
    const cur = byDay.get(day) ?? { workouts: 0, volumeKg: 0 };
    cur.workouts += 1;
    cur.volumeKg += volCache.get(w.id) ?? 0;
    byDay.set(day, cur);
  }
  const out: CalendarDay[] = [];
  const cursor = new Date(opts.from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date(opts.to);
  end.setHours(0, 0, 0, 0);
  for (let d = new Date(cursor); d.getTime() <= end.getTime(); d.setDate(d.getDate() + 1)) {
    const day = dayKey(d);
    const cur = byDay.get(day);
    out.push({ day, workouts: cur?.workouts ?? 0, volumeKg: cur?.volumeKg ?? 0 });
  }
  return out;
}

export interface MonthHistory {
  month: string;
  sessions: number;
  volumeKg: number;
  workouts: Workout[];
}

/** Months newest-first with totals (for History 5.5, paginated by month). */
export function historyByMonth(db: AppDb, opts: { limit?: number; before?: number } = {}): MonthHistory[] {
  let wRows = completedWorkouts(db);
  if (opts.before != null) wRows = wRows.filter((w) => w.startedAt < opts.before!);
  wRows.sort((a, b) => b.startedAt - a.startedAt);
  const sets = workingSets(db);
  const byWorkoutSets = new Map<string, Pick<WorkingSetInfo, 'exerciseId' | 'weightKg' | 'reps'>[]>();
  for (const s of sets) {
    const arr = byWorkoutSets.get(s.workoutId) ?? [];
    arr.push(s);
    byWorkoutSets.set(s.workoutId, arr);
  }
  const volCache = new Map<string, number>();
  for (const [wid, arr] of byWorkoutSets) volCache.set(wid, volumeOf(db, arr));

  const months = new Map<string, MonthHistory>();
  for (const w of wRows) {
    const d = new Date(w.startedAt);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let m = months.get(month);
    if (!m) {
      m = { month, sessions: 0, volumeKg: 0, workouts: [] };
      months.set(month, m);
    }
    m.sessions += 1;
    m.volumeKg += volCache.get(w.id) ?? 0;
    m.workouts.push(w as Workout);
  }
  const ordered = [...months.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
  return opts.limit != null ? ordered.slice(0, opts.limit) : ordered;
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

/** Weight points `{ t, v }` oldest-first (for the weight card + MA7). */
export function weightSeries(db: AppDb, opts: { since?: number } = {}): { t: number; v: number }[] {
  return listMeasurements(db, 'weight', { since: opts.since }).map((m) => ({ t: m.measuredAt, v: m.value }));
}
