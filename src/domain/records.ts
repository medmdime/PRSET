// Personal records (spec 03.4, 03.13, 05.2 d). Pure.
//
// Records are a DERIVED view: they are recomputed from history, never merged
// across devices. `detectRecords` is used twice:
//   1. live in the logger (badge 🏆 on the row as soon as a set beats a PR),
//   2. at save time to persist personal_records rows and pr_flags.

import { epley1RM, formatNumber, formatWeight, isWorkingSet, setVolumeKg, type SetLike, type WeightUnit } from './calc';
import type { MeasureType, Muscle, PrKind } from './enums';

/** The best known values for one exercise BEFORE the current workout. */
export interface ExerciseBests {
  maxWeightKg: number | null;
  e1rmKg: number | null;
  sessionVolumeKg: number | null;
  /** best reps per weight tier (kg → reps) */
  repsAtWeight: Record<string, number>;
  /** when/where maxWeightKg was achieved (spec 05.2 d: card caption → workout) */
  maxWeightAt: number | null;
  maxWeightWorkoutId: string | null;
  /** when/where e1rmKg was achieved */
  e1rmAt: number | null;
  e1rmWorkoutId: string | null;
  /** when/where sessionVolumeKg was achieved */
  sessionVolumeAt: number | null;
  sessionVolumeWorkoutId: string | null;
}

export const emptyBests = (): ExerciseBests => ({
  maxWeightKg: null,
  e1rmKg: null,
  sessionVolumeKg: null,
  repsAtWeight: {},
  maxWeightAt: null,
  maxWeightWorkoutId: null,
  e1rmAt: null,
  e1rmWorkoutId: null,
  sessionVolumeAt: null,
  sessionVolumeWorkoutId: null,
});

/** Key for the reps-at-weight table; weights are rounded to 0.25 kg to survive float noise. */
export const weightKey = (kg: number) => String(Math.round(kg * 4) / 4);

export interface RecordHit {
  kind: PrKind;
  /** new value (kg, or reps for reps_at_weight) */
  value: number;
  previous: number | null;
  /** for reps_at_weight */
  weightKg?: number;
  /** index of the set that produced the record (undefined for session_volume) */
  setIndex?: number;
}

/**
 * Fold a list of historical working sets (all completed workouts of ONE
 * exercise, any order) into the bests table. Each workout may carry its
 * `achievedAt` (startedAt) and `workoutId` so cards can caption the date
 * and link to the workout (spec 05.2 d); absent → provenance stays null.
 */
export function buildBests(
  history: { sets: SetLike[]; measureType: MeasureType; achievedAt?: number; workoutId?: string }[],
): ExerciseBests {
  const b = emptyBests();
  for (const workout of history) {
    const achievedAt = workout.achievedAt ?? null;
    const workoutId = workout.workoutId ?? null;
    let volume = 0;
    for (const s of workout.sets) {
      if (!isWorkingSet(s)) continue;
      volume += setVolumeKg(s, workout.measureType);
      if (workout.measureType === 'weight_reps' || workout.measureType === 'reps') {
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        if (w > 0 && (b.maxWeightKg == null || w > b.maxWeightKg)) {
          b.maxWeightKg = w;
          b.maxWeightAt = achievedAt;
          b.maxWeightWorkoutId = workoutId;
        }
        const e = w > 0 && r > 0 ? epley1RM(w, r) : null;
        if (e != null && (b.e1rmKg == null || e > b.e1rmKg)) {
          b.e1rmKg = e;
          b.e1rmAt = achievedAt;
          b.e1rmWorkoutId = workoutId;
        }
        if (w > 0 && r > 0) {
          const k = weightKey(w);
          if ((b.repsAtWeight[k] ?? 0) < r) b.repsAtWeight[k] = r;
        }
      }
    }
    if (volume > 0 && (b.sessionVolumeKg == null || volume > b.sessionVolumeKg)) {
      b.sessionVolumeKg = volume;
      b.sessionVolumeAt = achievedAt;
      b.sessionVolumeWorkoutId = workoutId;
    }
  }
  return b;
}

/**
 * Compare the sets of the CURRENT workout for one exercise against the bests.
 * Returns every record hit. Within the workout, a later set only counts as a
 * record if it also beats the earlier sets of the same workout.
 */
export function detectRecords(currentSets: SetLike[], measureType: MeasureType, bests: ExerciseBests): RecordHit[] {
  const hits: RecordHit[] = [];
  if (measureType !== 'weight_reps' && measureType !== 'reps') {
    // duration/cardio/assisted: only session volume could apply and it is 0 → no records in V1
    return hits;
  }
  let runMax = bests.maxWeightKg;
  let runE1rm = bests.e1rmKg;
  const runReps: Record<string, number> = { ...bests.repsAtWeight };
  let volume = 0;

  currentSets.forEach((s, i) => {
    if (!isWorkingSet(s)) return;
    const w = s.weightKg ?? 0;
    const r = s.reps ?? 0;
    volume += setVolumeKg(s, measureType);
    if (w <= 0 || r <= 0) return;

    if (runMax == null || w > runMax) {
      hits.push({ kind: 'max_weight', value: w, previous: runMax, setIndex: i });
      runMax = w;
    }
    const e = epley1RM(w, r);
    if (e != null && (runE1rm == null || e > runE1rm + 1e-9)) {
      hits.push({ kind: 'e1rm', value: e, previous: runE1rm, setIndex: i });
      runE1rm = e;
    }
    const k = weightKey(w);
    if ((runReps[k] ?? 0) < r) {
      hits.push({ kind: 'reps_at_weight', value: r, previous: runReps[k] ?? null, weightKg: w, setIndex: i });
      runReps[k] = r;
    }
  });

  if (volume > 0 && (bests.sessionVolumeKg == null || volume > bests.sessionVolumeKg)) {
    hits.push({ kind: 'session_volume', value: volume, previous: bests.sessionVolumeKg });
  }
  return hits;
}

/**
 * Celebration hero order (spec 03 §3.11): e1rm > max_weight >
 * reps_at_weight > session_volume. Unknown kinds sort last.
 */
export const RECORD_KIND_PRIORITY: readonly PrKind[] = ['e1rm', 'max_weight', 'reps_at_weight', 'session_volume'];

/** Comparator for celebration records: lower rank (higher priority) first. Stable for equal kinds. */
export function compareRecordKinds(a: { kind: string }, b: { kind: string }): number {
  const rank = (kind: string): number => {
    const i = (RECORD_KIND_PRIORITY as readonly string[]).indexOf(kind);
    return i < 0 ? RECORD_KIND_PRIORITY.length : i;
  };
  return rank(a.kind) - rank(b.kind);
}

/** Keep only the LAST hit per (exerciseId, kind, weightKg) — that is the value to persist. */
export function finalRecords(hits: (RecordHit & { exerciseId?: string })[]): (RecordHit & { exerciseId?: string })[] {
  const map = new Map<string, RecordHit & { exerciseId?: string }>();
  for (const h of hits) map.set(`${(h as { exerciseId?: string }).exerciseId ?? ''}:${h.kind}:${h.weightKg ?? ''}`, h);
  return [...map.values()];
}

/** Set indices that carry at least one record — for the 🏆 badge on the row. */
export function recordSetIndices(hits: RecordHit[]): Set<number> {
  const s = new Set<number>();
  for (const h of hits) if (h.setIndex != null) s.add(h.setIndex);
  return s;
}

/**
 * Format a record value for display (spec 03 §3.10b/§3.11).
 * Weight kinds render in the user's unit; reps_at_weight renders a rep count.
 */
export function formatRecordValue(kind: PrKind, value: number, unit: WeightUnit): string {
  if (kind === 'reps_at_weight') {
    const n = formatNumber(value, 'fr', 0);
    return value === 1 ? `${n} rep` : `${n} reps`;
  }
  return formatWeight(value, unit);
}

/**
 * Format the improvement over the previous best for display (spec 03 §3.10b).
 * Null when there is no previous best (first record): no delta is shown.
 */
export function formatRecordDelta(kind: PrKind, value: number, previous: number | null, unit: WeightUnit): string | null {
  if (previous == null) return null;
  const delta = value - previous;
  if (kind === 'reps_at_weight') {
    const n = formatNumber(delta, 'fr', 0);
    return delta === 1 ? `${n} rep` : `${n} reps`;
  }
  return formatWeight(delta, unit);
}

/**
 * Primary/secondary muscles worked by a list of exercises (spec 03 §3.10b).
 * Dedupes; a muscle already primary never repeats as secondary.
 */
export function musclesOf(exercises: { primaryMuscle: Muscle; secondaryMuscles: Muscle[] }[]): { primary: Muscle[]; secondary: Muscle[] } {
  const primary: Muscle[] = [];
  for (const e of exercises) {
    if (!primary.includes(e.primaryMuscle)) primary.push(e.primaryMuscle);
  }
  const secondary: Muscle[] = [];
  for (const e of exercises) {
    for (const m of e.secondaryMuscles ?? []) {
      if (!primary.includes(m) && !secondary.includes(m)) secondary.push(m);
    }
  }
  return { primary, secondary };
}
