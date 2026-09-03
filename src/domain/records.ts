// Personal records (spec 03.4, 03.13, 05.2 d). Pure.
//
// Records are a DERIVED view: they are recomputed from history, never merged
// across devices. `detectRecords` is used twice:
//   1. live in the logger (badge 🏆 on the row as soon as a set beats a PR),
//   2. at save time to persist personal_records rows and pr_flags.

import { epley1RM, isWorkingSet, setVolumeKg, type SetLike } from './calc';
import type { MeasureType, PrKind } from './enums';

/** The best known values for one exercise BEFORE the current workout. */
export interface ExerciseBests {
  maxWeightKg: number | null;
  e1rmKg: number | null;
  sessionVolumeKg: number | null;
  /** best reps per weight tier (kg → reps) */
  repsAtWeight: Record<string, number>;
}

export const emptyBests = (): ExerciseBests => ({ maxWeightKg: null, e1rmKg: null, sessionVolumeKg: null, repsAtWeight: {} });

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
 * exercise, any order) into the bests table.
 */
export function buildBests(history: { sets: SetLike[]; measureType: MeasureType }[]): ExerciseBests {
  const b = emptyBests();
  for (const workout of history) {
    let volume = 0;
    for (const s of workout.sets) {
      if (!isWorkingSet(s)) continue;
      volume += setVolumeKg(s, workout.measureType);
      if (workout.measureType === 'weight_reps' || workout.measureType === 'reps') {
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        if (w > 0 && (b.maxWeightKg == null || w > b.maxWeightKg)) b.maxWeightKg = w;
        const e = w > 0 && r > 0 ? epley1RM(w, r) : null;
        if (e != null && (b.e1rmKg == null || e > b.e1rmKg)) b.e1rmKg = e;
        if (w > 0 && r > 0) {
          const k = weightKey(w);
          if ((b.repsAtWeight[k] ?? 0) < r) b.repsAtWeight[k] = r;
        }
      }
    }
    if (volume > 0 && (b.sessionVolumeKg == null || volume > b.sessionVolumeKg)) b.sessionVolumeKg = volume;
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
