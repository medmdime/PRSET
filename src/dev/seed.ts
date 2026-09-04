// Dev seed dataset (G-056): one-tap realistic data so every screen can be
// checked with content. `buildSeedPlan` is pure (tested); `applySeed` and
// `wipeSeed` go through the repositories only — never raw SQL.

import { getProgram } from '@/catalog/programs';
import type { MeasurementKind } from '@/domain/enums';
import type { AppDb } from '@/db/types';
import { addMeasurement, deleteMeasurement, listMeasurements } from '@/db/repo/measurements';
import {
  createFolder,
  createRoutine,
  deleteFolder,
  deleteRoutine,
  listRoutines,
  setRoutineExercises,
  type RoutineExerciseInput,
} from '@/db/repo/routines';
import { deleteWorkout, insertCompletedWorkout, listWorkouts } from '@/db/repo/workouts';

/** Prefix tagging every row the seed creates, so the wipe is exact. */
export const SEED_TAG = '[SEED]';

const DAY = 86_400_000;

export interface SeedSet {
  weightKg: number;
  reps: number;
}

export interface SeedExercise {
  exerciseId: string;
  sets: SeedSet[];
  supersetGroup?: number | null;
  note?: string | null;
}

export interface SeedWorkout {
  title: string;
  routineTitle: string;
  startedAt: number;
  endedAt: number;
  description?: string | null;
  exercises: SeedExercise[];
}

export interface SeedRoutineExercise {
  exerciseId: string;
  targetWeightKg: number;
  targetReps: number;
  sets: number;
}

export interface SeedRoutine {
  title: string;
  note?: string | null;
  exercises: SeedRoutineExercise[];
}

export interface SeedMeasurement {
  kind: MeasurementKind;
  value: number;
  measuredAt: number;
}

export interface SeedPlan {
  folderName: string;
  routines: SeedRoutine[];
  /** One routine copied from a bundled program template. */
  program: { programId: string; routineIndex: number };
  workouts: SeedWorkout[];
  measurements: SeedMeasurement[];
  weightGoalKg: number;
}

export interface SeedCounts {
  workouts: number;
  routines: number;
  measurements: number;
}

export interface WipeCounts extends SeedCounts {
  folders: number;
}

interface ExerciseBase {
  id: string;
  base: number;
  step: number;
}

const PUSH: ExerciseBase[] = [
  { id: 'developpe-couche-barre', base: 60, step: 2.5 },
  { id: 'developpe-incline-halteres', base: 44, step: 2 },
  { id: 'developpe-militaire', base: 38, step: 1.25 },
  { id: 'extension-triceps-poulie', base: 25, step: 1.25 },
  { id: 'oiseau-halteres', base: 12, step: 1 },
];

const PULL: ExerciseBase[] = [
  { id: 'rowing-barre', base: 60, step: 2.5 },
  { id: 'tirage-vertical', base: 65, step: 2.5 },
  { id: 'tirage-horizontal', base: 55, step: 2.5 },
  { id: 'curl-barre', base: 28, step: 1 },
  { id: 'curl-marteau', base: 14, step: 1 },
];

const LEGS: ExerciseBase[] = [
  { id: 'squat-barre', base: 80, step: 2.5 },
  { id: 'presse-a-cuisses', base: 120, step: 5 },
  { id: 'souleve-de-terre-roumain', base: 70, step: 2.5 },
  { id: 'leg-extension', base: 45, step: 2.5 },
  { id: 'leg-curl-assis', base: 40, step: 2.5 },
];

/** 14 sessions over 8 weeks, newest last in the array. */
const DAYS_AGO = [54, 50, 46, 42, 38, 34, 30, 26, 22, 18, 14, 10, 6, 2];
const ROTATION = ['Push', 'Pull', 'Legs'] as const;

function tableFor(kind: 'Push' | 'Pull' | 'Legs'): ExerciseBase[] {
  return kind === 'Push' ? PUSH : kind === 'Pull' ? PULL : LEGS;
}

function setsOf(weightKg: number, reps = 8, count = 4): SeedSet[] {
  return Array.from({ length: count }, () => ({ weightKg, reps }));
}

/**
 * Pure description of the demo dataset, derived from `now` (spec
 * ARCHITECTURE §repositories: plans are data, writes go through repos).
 */
export function buildSeedPlan(now: number): SeedPlan {
  const occurrences: Record<string, number> = { Push: 0, Pull: 0, Legs: 0 };
  const workouts: SeedWorkout[] = DAYS_AGO.map((daysAgo, i) => {
    const kind = ROTATION[i % ROTATION.length] as 'Push' | 'Pull' | 'Legs';
    const k = occurrences[kind] ?? 0;
    occurrences[kind] = k + 1;
    const startedAt = now - daysAgo * DAY;
    const isLatestPush = i === 12;
    return {
      title: `${SEED_TAG} ${kind}`,
      routineTitle: kind,
      startedAt,
      endedAt: startedAt + 75 * 60_000,
      description: isLatestPush ? `${SEED_TAG} Evening session, felt strong` : null,
      exercises: tableFor(kind).map((ex, idx) => ({
        exerciseId: ex.id,
        sets: setsOf(ex.base + ex.step * k),
        supersetGroup: isLatestPush && idx >= 3 ? 1 : null,
        note: isLatestPush && idx === 0 ? `${SEED_TAG} kept a slight arch` : null,
      })),
    };
  });

  // Routine targets track the latest session weights.
  const latestK: Record<string, number> = { Push: 4, Pull: 4, Legs: 3 };
  const routines: SeedRoutine[] = (['Push', 'Pull', 'Legs'] as const).map((kind) => ({
    title: `${SEED_TAG} ${kind}`,
    note: `${SEED_TAG} demo routine`,
    exercises: tableFor(kind).map((ex) => ({
      exerciseId: ex.id,
      targetWeightKg: ex.base + ex.step * (latestK[kind] ?? 0),
      targetReps: 8,
      sets: 4,
    })),
  }));

  // 30 daily weigh-ins with a slow downward trend + 2 waist entries.
  const measurements: SeedMeasurement[] = [];
  for (let d = 29; d >= 0; d--) {
    measurements.push({
      kind: 'weight',
      value: Math.round((82 - (29 - d) * 0.1) * 10) / 10,
      measuredAt: now - d * DAY,
    });
  }
  measurements.push({ kind: 'waist', value: 86, measuredAt: now - 28 * DAY });
  measurements.push({ kind: 'waist', value: 84, measuredAt: now });

  return {
    folderName: `${SEED_TAG} PPL`,
    routines,
    program: { programId: 'debutant-full-body-3j', routineIndex: 0 },
    workouts,
    measurements,
    weightGoalKg: 76,
  };
}

/** Insert the whole plan through the repositories; records recompute on save. */
export function applySeed(db: AppDb, plan: SeedPlan): SeedCounts {
  const folder = createFolder(db, plan.folderName);
  const routineIdByTitle = new Map<string, string>();

  for (const routine of plan.routines) {
    const created = createRoutine(db, { title: routine.title, note: routine.note ?? null, folderId: folder.id });
    const inputs: RoutineExerciseInput[] = routine.exercises.map((ex, idx) => ({
      exerciseId: ex.exerciseId,
      position: idx,
      sets: Array.from({ length: ex.sets }, (_, sIdx) => ({
        position: sIdx,
        setType: 'N' as const,
        targetRepsMin: ex.targetReps,
        targetRepsMax: ex.targetReps,
        targetWeightKg: ex.targetWeightKg,
      })),
    }));
    setRoutineExercises(db, created.id, inputs);
    routineIdByTitle.set(routine.title.replace(`${SEED_TAG} `, ''), created.id);
  }

  // One routine copied from a bundled program template (tagged for the wipe).
  const program = getProgram(plan.program.programId);
  if (program) {
    const entry = program.routines[plan.program.routineIndex];
    if (entry) {
      const created = createRoutine(db, {
        title: `${SEED_TAG} ${entry.title} (program)`,
        note: `${SEED_TAG} from program ${program.id}`,
        folderId: folder.id,
      });
      const inputs: RoutineExerciseInput[] = entry.exercises.map((ex, idx) => ({
        exerciseId: ex.exerciseId,
        position: idx,
        supersetGroup: ex.supersetGroup ?? null,
        restSeconds: ex.restSeconds ?? null,
        note: ex.note ?? null,
        sets: ex.sets.map((s, sIdx) => ({
          position: sIdx,
          setType: s.setType,
          targetRepsMin: s.targetRepsMin ?? null,
          targetRepsMax: s.targetRepsMax ?? null,
          targetWeightKg: s.targetWeightKg ?? null,
          targetRpe: s.targetRpe ?? null,
          targetDurationS: s.targetDurationS ?? null,
          targetDistanceM: s.targetDistanceM ?? null,
        })),
      }));
      setRoutineExercises(db, created.id, inputs);
    }
  }

  for (const workout of plan.workouts) {
    insertCompletedWorkout(db, {
      workout: {
        title: workout.title,
        startedAt: workout.startedAt,
        endedAt: workout.endedAt,
        description: workout.description ?? null,
        routineId: routineIdByTitle.get(workout.routineTitle) ?? null,
      },
      exercises: workout.exercises.map((ex, idx) => ({
        exerciseId: ex.exerciseId,
        position: idx,
        supersetGroup: ex.supersetGroup ?? null,
        note: ex.note ?? null,
        sets: ex.sets.map((s, sIdx) => ({
          position: sIdx,
          setType: 'N' as const,
          weightKg: s.weightKg,
          reps: s.reps,
          completed: true,
          completedAt: workout.endedAt,
        })),
      })),
    });
  }

  for (const measurement of plan.measurements) {
    addMeasurement(db, {
      kind: measurement.kind,
      value: measurement.value,
      measuredAt: measurement.measuredAt,
      note: `${SEED_TAG} demo`,
    });
  }

  const routineCount = listRoutines(db, { includeArchived: true }).filter((r) => r.title.startsWith(SEED_TAG)).length;
  return { workouts: plan.workouts.length, routines: routineCount, measurements: plan.measurements.length };
}

/** Soft-delete exactly what the seed created; derived records recompute. */
export function wipeSeed(db: AppDb): WipeCounts {
  const seededWorkouts = listWorkouts(db).filter((w) => w.title.startsWith(SEED_TAG));
  for (const workout of seededWorkouts) deleteWorkout(db, workout.id);

  const seededRoutines = listRoutines(db, { includeArchived: true }).filter((r) => r.title.startsWith(SEED_TAG));
  const folderIds = new Set<string>();
  for (const routine of seededRoutines) {
    if (routine.folderId) folderIds.add(routine.folderId);
    deleteRoutine(db, routine.id);
  }
  for (const folderId of folderIds) deleteFolder(db, folderId);

  const kinds: MeasurementKind[] = ['weight', 'waist'];
  let measurements = 0;
  for (const kind of kinds) {
    const seeded = listMeasurements(db, kind).filter((m) => m.note?.startsWith(SEED_TAG) ?? false);
    for (const row of seeded) deleteMeasurement(db, row.id);
    measurements += seeded.length;
  }

  return { workouts: seededWorkouts.length, routines: seededRoutines.length, measurements, folders: folderIds.size };
}
