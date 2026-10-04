// Records repository — recomputeRecords, getBests, listRecords, etc.
// Derived data: personal_records is hard-deleted and rebuilt.

import { and, desc, eq, ne } from 'drizzle-orm';

import { epley1RM, isWorkingSet, setVolumeKg } from '@/domain/calc';
import { buildBests, detectRecords, finalRecords, emptyBests, weightKey } from '@/domain/records';
import type { MeasureType, PrKind } from '@/domain/enums';
import { personalRecords, workouts, workoutSets } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { newId, now } from '@/lib/ids';
import { measureTypeOf } from '@/db/repo/exercises';
import { selectCompletedExerciseSets } from '@/db/repo/_history';

export type RecordHitWithExercise = import('@/domain/records').RecordHit & { exerciseId: string };

function toSetLike(s: typeof workoutSets.$inferSelect) {
  return {
    setType: s.setType as import('@/domain/enums').SetType,
    completed: !!s.completed,
    weightKg: s.weightKg,
    reps: s.reps,
    durationS: s.durationS,
    distanceM: s.distanceM,
  };
}

/**
 * Recompute personal_records and pr_flags for the given exerciseIds.
 * One join loads the completed history of ALL requested exercises; rows are
 * grouped per (exercise, workout) in JS and folded chronologically with
 * emptyBests, calling detectRecords per workout. Delete + rebuild + prCount
 * refresh run in a single transaction (F-005 §3).
 */
export function recomputeRecords(db: AppDb, exerciseIds: string[]) {
  const uniqIds = [...new Set(exerciseIds)];
  if (uniqIds.length === 0) return;
  return db.transaction((tx) => {
    // Hard-delete existing PRs for those exercises
    for (const exId of uniqIds) {
      tx.delete(personalRecords).where(eq(personalRecords.exerciseId, exId)).run();
    }

    // One query for the whole history, grouped per (exercise, workout) in JS.
    const rows = selectCompletedExerciseSets(tx, uniqIds);
    const byExercise = new Map<string, { workout: (typeof rows)[number]['workout']; sets: (typeof rows)[number]['set'][] }[]>();
    const workoutOrder = new Map<string, Map<string, number>>();
    for (const r of rows) {
      const exId = r.workoutExercise.exerciseId;
      let groups = byExercise.get(exId);
      if (!groups) {
        groups = [];
        byExercise.set(exId, groups);
        workoutOrder.set(exId, new Map());
      }
      const order = workoutOrder.get(exId)!;
      let idx = order.get(r.workout.id);
      if (idx == null) {
        idx = groups.length;
        order.set(r.workout.id, idx);
        groups.push({ workout: r.workout, sets: [] });
      }
      groups[idx]!.sets.push(r.set);
    }

    const touchedWorkoutIds = new Set<string>();

    for (const exId of uniqIds) {
      const mt = measureTypeOf(tx, exId);
      const history = byExercise.get(exId) ?? [];
      for (const h of history) touchedWorkoutIds.add(h.workout.id);

      // Fold chronologically, collecting finalRecords per workout as rows
      let bests = emptyBests();
      const rowsToInsert: (typeof personalRecords.$inferInsert)[] = [];
      // Also need to rewrite pr_flags on sets — collect updates per set
      const prFlagsBySetId = new Map<string, PrKind[]>();

      for (const { workout, sets } of history) {
        // Detect records against running bests
        const setLikes = sets.map(toSetLike);
        const hits = detectRecords(setLikes, mt, bests);
        const finals = finalRecords(hits);

        // For session_volume, it's a workout-level record, not tied to a set index
        // For others, map to workout_set id via setIndex
        for (const h of finals) {
          let workoutSetId: string | null = null;
          if (h.setIndex != null) {
            workoutSetId = sets[h.setIndex]?.id ?? null;
          }
          rowsToInsert.push({
            id: newId(),
            exerciseId: exId,
            kind: h.kind,
            weightKg: h.weightKg ?? null,
            value: h.value,
            previousValue: h.previous ?? null,
            workoutId: workout.id,
            workoutSetId,
            achievedAt: workout.startedAt,
            createdAt: now(),
            updatedAt: now(),
          });
        }

        // Build pr_flags per set for this workout: which set indices carry at least one record?
        const flagsByIdx = new Map<number, Set<PrKind>>();
        for (const h of hits) {
          if (h.setIndex == null) continue;
          if (!flagsByIdx.has(h.setIndex)) flagsByIdx.set(h.setIndex, new Set());
          flagsByIdx.get(h.setIndex)!.add(h.kind);
        }
        for (let i = 0; i < sets.length; i++) {
          const setId = sets[i]!.id;
          const kinds = flagsByIdx.get(i);
          prFlagsBySetId.set(setId, kinds && kinds.size > 0 ? [...kinds] : []);
        }

        // Manual incremental update for next iteration: apply volume and max etc from current sets
        let vol = 0;
        for (const s of setLikes) {
          if (!isWorkingSet(s)) continue;
          vol += setVolumeKg(s, mt);
          const w = s.weightKg ?? 0;
          const r = s.reps ?? 0;
          if (mt === 'weight_reps' || mt === 'reps') {
            if (w > 0 && (bests.maxWeightKg == null || w > bests.maxWeightKg)) bests.maxWeightKg = w;
            const e = w > 0 && r > 0 ? epley1RM(w, r) : null;
            if (e != null && (bests.e1rmKg == null || e > bests.e1rmKg)) bests.e1rmKg = e;
            if (w > 0 && r > 0) {
              const k = weightKey(w);
              if ((bests.repsAtWeight[k] ?? 0) < r) bests.repsAtWeight[k] = r;
            }
          }
        }
        if (vol > 0 && (bests.sessionVolumeKg == null || vol > bests.sessionVolumeKg)) bests.sessionVolumeKg = vol;
      }

      // Insert new PR rows
      for (const row of rowsToInsert) {
        tx.insert(personalRecords).values(row).run();
      }

      // Rewrite pr_flags on sets
      for (const [setId, flags] of prFlagsBySetId.entries()) {
        tx.update(workoutSets)
          .set({ prFlags: flags } as never)
          .where(eq(workoutSets.id, setId))
          .run();
      }
    }

    // Keep cached aggregates right: prCount = rebuilt rows per touched workout
    // (counts rows of every exercise, including ones outside this rebuild).
    //
    // `updatedAt` is deliberately left alone. It is the last-write-wins clock
    // of the sync (docs/ARCHITECTURE.md §5), and prCount — like prFlags above —
    // is derived data that every device recomputes for itself after a merge.
    // Stamping here would mark every past workout of these exercises as
    // "edited now" on each finish, restore or import, and that copy would
    // then overwrite a real edit made on another device.
    for (const workoutId of touchedWorkoutIds) {
      const count = tx
        .select()
        .from(personalRecords)
        .where(eq(personalRecords.workoutId, workoutId))
        .all().length;
      tx.update(workouts)
        .set({ prCount: count } as never)
        .where(and(eq(workouts.id, workoutId), ne(workouts.prCount, count)))
        .run();
    }
  });
}

export function getBests(db: AppDb, exerciseId: string, opts: { excludeWorkoutId?: string } = {}) {
  const mt = measureTypeOf(db, exerciseId);
  const rows = selectCompletedExerciseSets(db, [exerciseId]);

  const history: { sets: import('@/domain/calc').SetLike[]; measureType: MeasureType; achievedAt: number; workoutId: string }[] = [];
  let curWorkoutId: string | null = null;
  let cur: import('@/domain/calc').SetLike[] = [];
  let curStartedAt = 0;
  const flush = () => {
    if (curWorkoutId != null) history.push({ sets: cur, measureType: mt, achievedAt: curStartedAt, workoutId: curWorkoutId });
    curWorkoutId = null;
    cur = [];
  };
  for (const r of rows) {
    if (opts.excludeWorkoutId && r.workout.id === opts.excludeWorkoutId) continue;
    if (r.workout.id !== curWorkoutId) {
      flush();
      curWorkoutId = r.workout.id;
      curStartedAt = r.workout.startedAt;
    }
    cur.push(toSetLike(r.set));
  }
  flush();
  return buildBests(history);
}

/**
 * Batched bests for several exercises (G-057): ONE `selectCompletedExerciseSets`
 * join for all ids, grouped per exercise then per workout in JS — same
 * semantics as calling `getBests` per exercise. The summary screen calls this
 * once and indexes by exercise id instead of one query per block.
 */
export function getBestsFor(
  db: AppDb,
  exerciseIds: string[],
  opts: { excludeWorkoutId?: string } = {},
): Record<string, ReturnType<typeof getBests>> {
  const uniq = [...new Set(exerciseIds)];
  const out: Record<string, ReturnType<typeof getBests>> = {};
  if (uniq.length === 0) return out;
  const rows = selectCompletedExerciseSets(db, uniq);
  const byExercise = new Map<string, typeof rows>();
  for (const r of rows) {
    if (opts.excludeWorkoutId && r.workout.id === opts.excludeWorkoutId) continue;
    const exId = r.workoutExercise.exerciseId;
    const list = byExercise.get(exId);
    if (list) list.push(r);
    else byExercise.set(exId, [r]);
  }
  for (const exId of uniq) {
    const mt = measureTypeOf(db, exId);
    const exRows = byExercise.get(exId) ?? [];
    const history: { sets: import('@/domain/calc').SetLike[]; measureType: MeasureType; achievedAt: number; workoutId: string }[] = [];
    let curWorkoutId: string | null = null;
    let cur: import('@/domain/calc').SetLike[] = [];
    let curStartedAt = 0;
    const flush = () => {
      if (curWorkoutId != null) history.push({ sets: cur, measureType: mt, achievedAt: curStartedAt, workoutId: curWorkoutId });
      curWorkoutId = null;
      cur = [];
    };
    for (const r of exRows) {
      if (r.workout.id !== curWorkoutId) {
        flush();
        curWorkoutId = r.workout.id;
        curStartedAt = r.workout.startedAt;
      }
      cur.push(toSetLike(r.set));
    }
    flush();
    out[exId] = buildBests(history);
  }
  return out;
}

export function listRecords(
  db: AppDb,
  opts: { exerciseId?: string; kind?: PrKind; workoutId?: string; limit?: number } = {},
) {
  let rows = db.select().from(personalRecords).orderBy(desc(personalRecords.achievedAt)).all() as (typeof personalRecords.$inferSelect)[];
  if (opts.exerciseId) rows = rows.filter((r) => r.exerciseId === opts.exerciseId);
  if (opts.kind) rows = rows.filter((r) => r.kind === opts.kind);
  if (opts.workoutId) rows = rows.filter((r) => r.workoutId === opts.workoutId);
  if (opts.limit) rows = rows.slice(0, opts.limit);
  return rows;
}

export function recentRecords(db: AppDb, limit = 10) {
  return db.select().from(personalRecords).orderBy(desc(personalRecords.achievedAt)).limit(limit).all() as (typeof personalRecords.$inferSelect)[];
}

/** Best single-set rep count of an exercise (tie → higher weight), with its workout. */
export function maxRepsOf(db: AppDb, exerciseId: string): { reps: number; weightKg: number | null; workoutId: string; date: number } | null {
  const rows = selectCompletedExerciseSets(db, [exerciseId]);
  let best: { reps: number; weightKg: number | null; workoutId: string; date: number } | null = null;
  for (const r of rows) {
    const s = r.set;
    if (!isWorkingSet({ setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps })) continue;
    const reps = s.reps ?? 0;
    if (reps <= 0) continue;
    const weightKg = s.weightKg ?? null;
    if (!best || reps > best.reps || (reps === best.reps && (weightKg ?? 0) > (best.weightKg ?? 0))) {
      best = { reps, weightKg, workoutId: r.workout.id, date: r.workout.startedAt };
    }
  }
  return best;
}

export function repsByWeightTable(
  db: AppDb,
  exerciseId: string,
): { reps: number; weightKg: number; workoutId: string; date: number }[] {
  const mt = measureTypeOf(db, exerciseId);
  // Only weight_reps and reps have meaningful weight
  if (mt !== 'weight_reps' && mt !== 'reps') return [];

  // One join for every working set of this exercise across completed workouts.
  const rows = selectCompletedExerciseSets(db, [exerciseId]);

  const bestByReps = new Map<number, { weightKg: number; workoutId: string; date: number }>();

  for (const r of rows) {
    const s = r.set;
    if (!isWorkingSet({ setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps })) continue;
    const reps = s.reps ?? 0;
    const weight = s.weightKg ?? 0;
    if (reps <= 0 || weight <= 0) continue;
    // Bucket 1..12 individually, 13+ as one bucket
    const bucket = reps >= 13 ? 13 : reps;
    const current = bestByReps.get(bucket);
    if (!current || weight > current.weightKg) {
      bestByReps.set(bucket, { weightKg: weight, workoutId: r.workout.id, date: r.workout.startedAt });
    }
  }

  const result: { reps: number; weightKg: number; workoutId: string; date: number }[] = [];
  for (let i = 1; i <= 12; i++) {
    const v = bestByReps.get(i);
    if (v) result.push({ reps: i, weightKg: v.weightKg, workoutId: v.workoutId, date: v.date });
  }
  const v13 = bestByReps.get(13);
  if (v13) result.push({ reps: 13, weightKg: v13.weightKg, workoutId: v13.workoutId, date: v13.date });
  return result;
}
