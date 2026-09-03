// Shared join loader for per-exercise history (F-005).
//
// Every per-exercise read is ONE select joining
// workout_sets → workout_exercises → workouts, filtered by
// `exercise_id IN (…)`, `status = 'completed'` and `deleted_at IS NULL`,
// ordered by `workouts.started_at`, then exercise/set position.
// Callers group the rows in JS. Repositories only — no RN imports.

import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import { workoutExercises, workoutSets, workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';

export interface ExerciseSetRow {
  workout: typeof workouts.$inferSelect;
  workoutExercise: typeof workoutExercises.$inferSelect;
  set: typeof workoutSets.$inferSelect;
}

/**
 * One query for the completed, non-deleted sets of the given exercises.
 * Spec F-005 §4: joins instead of one query per workout.
 */
export function selectCompletedExerciseSets(db: AppDb, exerciseIds: string[]): ExerciseSetRow[] {
  const uniq = [...new Set(exerciseIds)];
  if (uniq.length === 0) return [];
  const rows = db
    .select({ workout: workouts, workoutExercise: workoutExercises, set: workoutSets })
    .from(workoutSets)
    .innerJoin(workoutExercises, eq(workoutSets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(
      and(
        inArray(workoutExercises.exerciseId, uniq),
        eq(workouts.status, 'completed'),
        isNull(workouts.deletedAt),
        isNull(workoutExercises.deletedAt),
        isNull(workoutSets.deletedAt),
      ),
    )
    .orderBy(asc(workouts.startedAt), asc(workoutExercises.position), asc(workoutSets.position))
    .all();
  return rows as unknown as ExerciseSetRow[];
}

export interface ExerciseUsageRow {
  exerciseId: string;
  workoutId: string;
  startedAt: number;
}

/**
 * One query for (exercise, completed workout) pairs — backs `usageStats`.
 */
export function selectCompletedExerciseUsage(db: AppDb): ExerciseUsageRow[] {
  const rows = db
    .select({
      exerciseId: workoutExercises.exerciseId,
      workoutId: workoutExercises.workoutId,
      startedAt: workouts.startedAt,
    })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt), isNull(workoutExercises.deletedAt)))
    .orderBy(asc(workouts.startedAt))
    .all();
  return rows as unknown as ExerciseUsageRow[];
}
