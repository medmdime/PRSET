// Records repository — recomputeRecords, getBests, listRecords, etc.
// Derived data: personal_records is hard-deleted and rebuilt.

import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { epley1RM, isWorkingSet, setVolumeKg } from '@/domain/calc';
import { buildBests, detectRecords, finalRecords, recordSetIndices, emptyBests, weightKey } from '@/domain/records';
import type { MeasureType, PrKind } from '@/domain/enums';
import { personalRecords, workouts, workoutExercises, workoutSets } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { newId, now } from '@/lib/ids';
import { measureTypeOf } from '@/db/repo/exercises';

export type RecordHitWithExercise = import('@/domain/records').RecordHit & { exerciseId: string };

/**
 * Recompute personal_records and pr_flags for the given exerciseIds.
 * Loads all completed non-deleted workouts containing each exercise ordered by startedAt asc,
 * folds with emptyBests, calling detectRecords per workout.
 */
export function recomputeRecords(db: AppDb, exerciseIds: string[]) {
  if (exerciseIds.length === 0) return;
  const uniqIds = [...new Set(exerciseIds)];
  // Hard-delete existing PRs for those exercises
  for (const exId of uniqIds) {
    db.delete(personalRecords).where(eq(personalRecords.exerciseId, exId)).run();
  }

  // For each exercise, collect history and rebuild
  for (const exId of uniqIds) {
    const mt = measureTypeOf(db, exId);
    // Load completed workouts containing this exercise, ordered by startedAt asc
    const workoutRows = db
      .select()
      .from(workouts)
      .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
      .orderBy(asc(workouts.startedAt))
      .all() as (typeof workouts.$inferSelect)[];

    // Filter to those that have a non-deleted workout_exercise for exId
    const history: { workout: typeof workoutRows[number]; sets: (typeof workoutSets.$inferSelect)[] }[] = [];
    for (const w of workoutRows) {
      const we = db
        .select()
        .from(workoutExercises)
        .where(and(eq(workoutExercises.workoutId, w.id), eq(workoutExercises.exerciseId, exId), isNull(workoutExercises.deletedAt)))
        .get();
      if (!we) continue;
      const sets = db
        .select()
        .from(workoutSets)
        .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
        .orderBy(asc(workoutSets.position))
        .all() as (typeof workoutSets.$inferSelect)[];
      history.push({ workout: w, sets });
    }

    // Fold chronologically, collecting finalRecords per workout as rows
    let bests = emptyBests();
    const rowsToInsert: (typeof personalRecords.$inferInsert)[] = [];
    // Also need to rewrite pr_flags on sets — collect updates per set
    const prFlagsBySetId = new Map<string, PrKind[]>();

    for (const { workout, sets } of history) {
      // Detect records against running bests
      const setLikes = sets.map((s) => ({
        setType: s.setType as import('@/domain/enums').SetType,
        completed: !!s.completed,
        weightKg: s.weightKg,
        reps: s.reps,
        durationS: s.durationS,
        distanceM: s.distanceM,
      }));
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
      // Note: recordSetIndices + kinds per set
      const indices = recordSetIndices(hits);
      // For each hit with setIndex, add its kind to that set's flags
      const flagsByIdx = new Map<number, Set<PrKind>>();
      for (const h of hits) {
        if (h.setIndex == null) continue;
        if (!flagsByIdx.has(h.setIndex)) flagsByIdx.set(h.setIndex, new Set());
        flagsByIdx.get(h.setIndex)!.add(h.kind);
      }
      // Now update prFlagsBySetId for sets that have hits; others will be cleared
      for (let i = 0; i < sets.length; i++) {
        const setId = sets[i]!.id;
        const kinds = flagsByIdx.get(i);
        if (kinds && kinds.size > 0) {
          // If multiple hits from same set, include all distinct kinds (final may have filtered but we want all)
          // Use flagsByIdx which already aggregates
          prFlagsBySetId.set(setId, [...kinds]);
        } else {
          // Ensure we clear flags for sets that previously had flags but now don't
          // We will explicitly set empty array later if not in map? But we need to know all sets.
          // We'll set empty for sets that were not in map but might have old flags.
          if (!prFlagsBySetId.has(setId)) prFlagsBySetId.set(setId, []);
          // Actually we want to ensure workouts after recompute have correct flags: for workouts where hits empty, all sets flags = [].
          // But if we set empty for all non-hit sets, we may override sets from other exercises? No, sets belong to one exercise via we.
          // So okay.
          // However we previously set empty only if not already set; for this workout, non-hit sets should be [].
          // We'll set [] explicitly for non-hit.
          if (!flagsByIdx.has(i)) prFlagsBySetId.set(setId, []);
        }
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
    if (rowsToInsert.length > 0) {
      // Use transaction for bulk insert? simple loop
      for (const row of rowsToInsert) {
        db.insert(personalRecords).values(row).run();
      }
    }

    // Rewrite pr_flags on sets
    for (const [setId, flags] of prFlagsBySetId.entries()) {
      db.update(workoutSets)
        .set({ prFlags: flags } as never)
        .where(eq(workoutSets.id, setId))
        .run();
    }
  }
}

export function getBests(db: AppDb, exerciseId: string, opts: { excludeWorkoutId?: string } = {}) {
  const mt = measureTypeOf(db, exerciseId);
  const workoutRows = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .orderBy(asc(workouts.startedAt))
    .all() as (typeof workouts.$inferSelect)[];

  const history: { sets: import('@/domain/calc').SetLike[]; measureType: MeasureType }[] = [];
  for (const w of workoutRows) {
    if (opts.excludeWorkoutId && w.id === opts.excludeWorkoutId) continue;
    const we = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), eq(workoutExercises.exerciseId, exerciseId), isNull(workoutExercises.deletedAt)))
      .get();
    if (!we) continue;
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    const setLikes = sets.map((s) => ({
      setType: s.setType as import('@/domain/enums').SetType,
      completed: !!s.completed,
      weightKg: s.weightKg,
      reps: s.reps,
      durationS: s.durationS,
      distanceM: s.distanceM,
    }));
    history.push({ sets: setLikes, measureType: mt });
  }
  return buildBests(history);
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

export function repsByWeightTable(
  db: AppDb,
  exerciseId: string,
): { reps: number; weightKg: number; workoutId: string; date: number }[] {
  const mt = measureTypeOf(db, exerciseId);
  // Only weight_reps and reps have meaningful weight
  if (mt !== 'weight_reps' && mt !== 'reps') return [];

  // Gather all working sets for this exercise across completed workouts
  const workoutRows = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .all() as (typeof workouts.$inferSelect)[];

  const bestByReps = new Map<number, { weightKg: number; workoutId: string; date: number }>();

  for (const w of workoutRows) {
    const we = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), eq(workoutExercises.exerciseId, exerciseId), isNull(workoutExercises.deletedAt)))
      .get();
    if (!we) continue;
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    for (const s of sets) {
      if (!isWorkingSet({ setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps })) continue;
      const reps = s.reps ?? 0;
      const weight = s.weightKg ?? 0;
      if (reps <= 0 || weight <= 0) continue;
      // Bucket 1..12 individually, 13+ as one bucket
      const bucket = reps >= 13 ? 13 : reps;
      const current = bestByReps.get(bucket);
      if (!current || weight > current.weightKg) {
        bestByReps.set(bucket, { weightKg: weight, workoutId: w.id, date: w.startedAt });
      }
    }
  }

  const result: { reps: number; weightKg: number; workoutId: string; date: number }[] = [];
  for (let r = 1; r <= 12; r++) {
    const v = bestByReps.get(r);
    if (v) result.push({ reps: r, weightKg: v.weightKg, workoutId: v.workoutId, date: v.date });
  }
  const v13 = bestByReps.get(13);
  if (v13) result.push({ reps: 13, weightKg: v13.weightKg, workoutId: v13.workoutId, date: v13.date });
  return result;
}
