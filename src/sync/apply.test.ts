// Tests for applyMerge (ticket T-081 §3): transaction, records, active conflict.

import { describe, expect, test } from 'bun:test';
import { and, eq, isNull } from 'drizzle-orm';

import { createTestDb } from '@/db/test-db';
import * as exercisesRepo from '@/db/repo/exercises';
import * as routinesRepo from '@/db/repo/routines';
import * as workoutsRepo from '@/db/repo/workouts';
import { personalRecords, routines, workoutSets, workouts } from '@/db/schema';
import { DEFAULT_SETTINGS } from '@/store/settings';

import { BackupApplyError, DRAFT_SUFFIX, applyMerge } from './apply';
import { parseBackup, serializeBackup } from './format';
import { mergeTables } from './merge';

const metaFor = (deviceId: string) => ({
  appVersion: '0.1.0',
  deviceId,
  settings: DEFAULT_SETTINGS,
  now: 1000,
});

/** Device B owns a finished workout (one working set) on a custom exercise. */
function seedRemoteFinished(db: ReturnType<typeof createTestDb>, title: string) {
  const ex = exercisesRepo.createCustomExercise(db, {
    name: `Bench ${title}`,
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const w = workoutsRepo.startWorkout(db, { title, startedAt: 1000 });
  const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
  workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
  workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
  return { ex, w, we };
}

describe('applyMerge writes', () => {
  test('rows new on either side land in the local DB and records are recomputed', () => {
    const dbA = createTestDb();
    const dbB = createTestDb();
    const routineA = routinesRepo.createRoutine(dbA, { title: 'Local routine' });
    const { ex, w } = seedRemoteFinished(dbB, 'Remote workout');

    const local = serializeBackup(dbA, metaFor('device-a'));
    const remote = serializeBackup(dbB, metaFor('device-b'));
    const merged = mergeTables(local, remote, { localOnboarded: true });
    const { touchedExerciseIds } = applyMerge(dbA, merged);

    const titles = dbA.select().from(routines).all().map((r) => r.title);
    expect(titles).toContain('Local routine');
    expect(dbA.select().from(workouts).all().map((r) => r.id)).toContain(w.id);
    expect(routineA.id).toBeDefined();

    // The merged finished workout recomputed derived records locally.
    expect(touchedExerciseIds).toContain(ex.id);
    expect(dbA.select().from(personalRecords).all().length).toBeGreaterThan(0);
  });

  test('a failing row leaves the DB unchanged (single transaction)', () => {
    const dbA = createTestDb();
    seedRemoteFinished(dbA, 'Baseline');
    const setsBefore = dbA.select().from(workoutSets).all().length;
    const workoutsBefore = dbA.select().from(workouts).all().length;

    const local = serializeBackup(dbA, metaFor('device-a'));
    const merged = mergeTables(local, local, { localOnboarded: true });
    const badId = 'bad-set-id';
    merged.merged.workout_sets.push({
      id: badId,
      workoutExerciseId: 'missing-parent',
      position: 0,
      setType: 'XX-INVALID',
      completed: false,
      createdAt: 1,
      updatedAt: 2,
      deletedAt: null,
      deviceId: 'device-b',
    });
    merged.changedIds.workout_sets.push(badId);

    expect(() => applyMerge(dbA, merged)).toThrow(BackupApplyError);
    expect(dbA.select().from(workoutSets).all().length).toBe(setsBefore);
    expect(dbA.select().from(workouts).all().length).toBe(workoutsBefore);
  });
});

describe('applyMerge active-workout conflict', () => {
  test('two active workouts → exactly one stays active; the older is kept as completed draft', () => {
    const dbA = createTestDb();
    const dbB = createTestDb();
    const older = workoutsRepo.startWorkout(dbA, { title: 'Old session', startedAt: 100 });
    const newer = workoutsRepo.startWorkout(dbB, { title: 'New session', startedAt: 200 });

    const merged = mergeTables(serializeBackup(dbA, metaFor('device-a')), serializeBackup(dbB, metaFor('device-b')), {
      localOnboarded: true,
    });
    applyMerge(dbA, merged);

    const actives = dbA
      .select()
      .from(workouts)
      .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
      .all();
    expect(actives.length).toBe(1);
    expect(actives[0]?.id).toBe(newer.id);

    const demoted = dbA.select().from(workouts).where(eq(workouts.id, older.id)).all()[0];
    expect(demoted?.status).toBe('completed');
    expect(demoted?.endedAt).toBe(101);
    expect(demoted?.title).toBe(`Old session${DRAFT_SUFFIX}`);
  });
});

describe('applyMerge round trip', () => {
  test('serialize → parse → merge → apply reproduces all rows and records on an empty DB', () => {
    const dbSource = createTestDb();
    const { ex } = seedRemoteFinished(dbSource, 'Round trip');
    const gone = routinesRepo.createRoutine(dbSource, { title: 'Deleted routine' });
    routinesRepo.deleteRoutine(dbSource, gone.id);

    const parsed = parseBackup(JSON.stringify(serializeBackup(dbSource, metaFor('device-a'))));
    const dbEmpty = createTestDb();
    const emptyBackup = serializeBackup(dbEmpty, metaFor('device-c'));
    const merged = mergeTables(emptyBackup, parsed, { localOnboarded: false });
    const { touchedExerciseIds } = applyMerge(dbEmpty, merged);

    // All rows reproduced, including the soft-deleted routine.
    expect(dbEmpty.select().from(workouts).all().length).toBe(1);
    expect(dbEmpty.select().from(workoutSets).all().length).toBe(1);
    expect(dbEmpty.select().from(routines).all().length).toBe(1);
    const restored = dbEmpty.select().from(routines).where(eq(routines.id, gone.id)).all()[0];
    expect(restored?.deletedAt).not.toBeNull();

    // Records are derived again from the applied sets.
    expect(touchedExerciseIds).toContain(ex.id);
    expect(dbEmpty.select().from(personalRecords).all().length).toBe(
      dbSource.select().from(personalRecords).all().length,
    );
  });
});
