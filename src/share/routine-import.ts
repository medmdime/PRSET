// Routine import (spec 04 §4.5, ticket T-034) — repo-level, RN-free.
// Confirming « Ajouter à mes routines » creates an INDEPENDENT copy: new
// routine/exercise/set rows. An exercise id that resolves locally (catalogue
// or one of my custom exercises) is reused; otherwise the embedded
// descriptor becomes a custom exercise — created once per distinct id and
// stored under the sender's id, so re-importing the same file resolves
// instead of duplicating. `bun test` runs this module directly.

import { and, eq, isNull } from 'drizzle-orm';

import { getCatalogExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { createCustomExercise } from '@/db/repo/exercises';
import { createRoutine, setRoutineExercises, type RoutineExerciseInput } from '@/db/repo/routines';

import type { RoutineFile } from './routine-file';

function resolveLocalExerciseId(db: AppDb, exerciseId: string): string | null {
  if (getCatalogExercise(exerciseId)) return exerciseId;
  const row = db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(eq(exercises.id, exerciseId), isNull(exercises.deletedAt)))
    .get();
  return row ? row.id : null;
}

/** Distinct exercise ids of the payload that exist neither in the catalogue nor in my customs. */
export function unknownExerciseIds(db: AppDb, file: RoutineFile): string[] {
  const unknown: string[] = [];
  for (const ex of file.routine.exercises) {
    if (unknown.includes(ex.exerciseId)) continue;
    if (!resolveLocalExerciseId(db, ex.exerciseId)) unknown.push(ex.exerciseId);
  }
  return unknown;
}

export interface ImportRoutineResult {
  routineId: string;
  createdExerciseIds: string[];
}

/**
 * Create the independent copy of a validated share payload: missing
 * exercises first (one custom exercise per distinct unknown id), then the
 * routine with its targets, rest, supersets and notes.
 */
export function importRoutineFile(db: AppDb, file: RoutineFile): ImportRoutineResult {
  return db.transaction((tx) => {
    const localId = new Map<string, string>();
    const createdExerciseIds: string[] = [];
    for (const ex of file.routine.exercises) {
      if (localId.has(ex.exerciseId)) continue;
      const resolved = resolveLocalExerciseId(tx, ex.exerciseId);
      if (resolved) {
        localId.set(ex.exerciseId, resolved);
        continue;
      }
      createCustomExercise(tx, {
        id: ex.exerciseId,
        name: ex.name,
        nameEn: ex.nameEn,
        measureType: ex.measureType,
        primaryMuscle: ex.primaryMuscle,
        secondaryMuscles: [...ex.secondaryMuscles],
        equipment: ex.equipment,
      });
      createdExerciseIds.push(ex.exerciseId);
      localId.set(ex.exerciseId, ex.exerciseId);
    }
    const routine = createRoutine(tx, { title: file.routine.title, note: file.routine.note });
    const inputs: RoutineExerciseInput[] = file.routine.exercises.map((ex, idx) => ({
      exerciseId: localId.get(ex.exerciseId) ?? ex.exerciseId,
      position: idx,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s, sIdx) => ({
        position: sIdx,
        setType: s.setType,
        targetRepsMin: s.targetRepsMin,
        targetRepsMax: s.targetRepsMax,
        targetWeightKg: s.targetWeightKg,
        targetRpe: s.targetRpe,
        targetDurationS: s.targetDurationS,
        targetDistanceM: s.targetDistanceM,
      })),
    }));
    setRoutineExercises(tx, routine.id, inputs);
    return { routineId: routine.id, createdExerciseIds };
  });
}
