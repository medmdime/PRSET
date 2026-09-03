// Tests for the backup file format (ticket T-081 §1).

import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as exercisesRepo from '@/db/repo/exercises';
import * as measurementsRepo from '@/db/repo/measurements';
import * as routinesRepo from '@/db/repo/routines';
import * as workoutsRepo from '@/db/repo/workouts';
import { personalRecords } from '@/db/schema';
import { DEFAULT_SETTINGS } from '@/store/settings';

import { BACKUP_SCHEMA_VERSION, BackupFormatError, isEmptyBackup, parseBackup, serializeBackup } from './format';

const meta = { appVersion: '0.1.0', deviceId: 'device-a', settings: DEFAULT_SETTINGS, now: 1234567890 };

function seedDb(db: ReturnType<typeof createTestDb>) {
  const ex = exercisesRepo.createCustomExercise(db, {
    name: 'Bench',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const w = workoutsRepo.startWorkout(db, { title: 'Push A', startedAt: 1000 });
  const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
  workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
  workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
  const routine = routinesRepo.createRoutine(db, { title: 'Push' });
  const softDeleted = routinesRepo.createRoutine(db, { title: 'Gone' });
  routinesRepo.deleteRoutine(db, softDeleted.id);
  return { ex, w, routine, softDeleted };
}

describe('serializeBackup', () => {
  test('includes every synced row including soft-deleted ones, excludes personal_records', () => {
    const db = createTestDb();
    const { softDeleted } = seedDb(db);
    const backup = serializeBackup(db, meta);

    expect(backup.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(backup.appVersion).toBe('0.1.0');
    expect(backup.deviceId).toBe('device-a');
    expect(backup.exportedAt).toBe(1234567890);

    // Live + soft-deleted routines are both present.
    const routineIds = backup.tables.routines.map((r) => r['id'] as string);
    expect(routineIds.length).toBe(2);
    const deleted = backup.tables.routines.find((r) => r['id'] === softDeleted.id);
    expect(deleted).toBeDefined();
    expect(deleted?.['deletedAt']).not.toBeNull();

    // Workouts, exercises, sets are all present.
    expect(backup.tables.workouts.length).toBe(1);
    expect(backup.tables.exercises.length).toBe(1);
    expect(backup.tables.workout_sets.length).toBe(1);

    // personal_records is derived — never part of the backup.
    expect('personal_records' in backup.tables).toBe(false);
    expect(db.select().from(personalRecords).all().length).toBeGreaterThan(0);
  });

  test('rows use camelCase property names as returned by drizzle', () => {
    const db = createTestDb();
    seedDb(db);
    const backup = serializeBackup(db, meta);
    const workout = backup.tables.workouts[0] as Record<string, unknown>;
    expect(workout).toBeDefined();
    expect('startedAt' in (workout ?? {})).toBe(true);
    expect('started_at' in (workout ?? {})).toBe(false);
  });
});

describe('parseBackup round trip', () => {
  test('serialize → JSON → parse preserves every row', () => {
    const db = createTestDb();
    seedDb(db);
    const backup = serializeBackup(db, meta);
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed).toEqual(backup);
  });

  test('rejects a wrong schemaVersion with BackupFormatError', () => {
    const db = createTestDb();
    seedDb(db);
    const raw = JSON.parse(JSON.stringify(serializeBackup(db, meta))) as Record<string, unknown>;
    raw['schemaVersion'] = 999;
    expect(() => parseBackup(JSON.stringify(raw))).toThrow(BackupFormatError);
  });

  test('rejects a missing table and non-JSON with BackupFormatError', () => {
    const db = createTestDb();
    seedDb(db);
    const raw = JSON.parse(JSON.stringify(serializeBackup(db, meta))) as {
      tables: Record<string, unknown>;
    };
    delete raw.tables['workouts'];
    expect(() => parseBackup(JSON.stringify(raw))).toThrow(BackupFormatError);
    expect(() => parseBackup('not json{{{')).toThrow(BackupFormatError);
  });
});

describe('isEmptyBackup', () => {
  test('empty database backup is empty; live workout/routine/measurement is not', () => {
    const db = createTestDb();
    expect(isEmptyBackup(serializeBackup(db, meta))).toBe(true);

    const w = workoutsRepo.startWorkout(db, { title: 'Live', startedAt: 100 });
    expect(isEmptyBackup(serializeBackup(db, meta))).toBe(false);
    workoutsRepo.deleteWorkout(db, w.id);
    // Only a soft-deleted workout left → empty again.
    expect(isEmptyBackup(serializeBackup(db, meta))).toBe(true);

    routinesRepo.createRoutine(db, { title: 'R' });
    expect(isEmptyBackup(serializeBackup(db, meta))).toBe(false);
  });

  test('a live measurement alone makes the backup non-empty', () => {
    const db = createTestDb();
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 80, measuredAt: 500 });
    expect(isEmptyBackup(serializeBackup(db, meta))).toBe(false);
  });
});
