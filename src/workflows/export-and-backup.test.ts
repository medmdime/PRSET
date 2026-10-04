// Journey 8 — getting data out and back in: the CSV export can be read by
// the importer, a backup restores a new phone row for row, and two phones
// that changed the same workout merge without losing anything.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, releaseClock, resetWorld, world } from './harness';

const { createTestDb } = await import('@/db/test-db');
const { resolveExercise } = await import('@/catalog/index');
const { addMeasurement, exportMeasurements } = await import('@/db/repo/measurements');
const { getBests } = await import('@/db/repo/records');
const { createRoutine, getRoutine, setRoutineExercises } = await import('@/db/repo/routines');
const { deleteWorkout, exportRows, getWorkout, listWorkouts, updateWorkout } = await import('@/db/repo/workouts');
const { measurementsToCsv, workoutsToCsv } = await import('@/export/csv');
const { parseHevy } = await import('@/import/hevy');
const { applyMerge } = await import('@/sync/apply');
const { BackupFormatError, SYNCED_TABLE_NAMES, isEmptyBackup, parseBackup, serializeBackup } = await import('@/sync/format');
const { mergeTables } = await import('@/sync/merge');

type Db = typeof world.db;

const BENCH = 'developpe-couche-barre';
const SQUAT = 'squat-barre';

beforeEach(resetWorld);
afterAll(releaseClock);

async function saveWorkout(title: string, exerciseId: string, sets: [number, number][]): Promise<string> {
  await world.act().startEmpty();
  await world.act().setTitle(title);
  await world.act().addExercises([exerciseId]);
  for (const [n, [weightKg, reps]] of sets.entries()) {
    const block = world.workout()!.exercises[0]!;
    if (n > 0) await world.act().addSet(block.id);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[n]!.id, { weightKg, reps });
  }
  const id = world.workout()!.id;
  advance({ minutes: 50 });
  await world.act().finish();
  advance({ days: 1 });
  return id;
}

const snapshot = (db: Db, deviceId: string) => serializeBackup(db, { appVersion: '1.0.0', deviceId, settings: world.settings() });

/** Everything a backup carries, as plain rows keyed by table, in a stable order. */
function rowsOf(db: Db) {
  const tables = snapshot(db, 'any').tables;
  return Object.fromEntries(
    SYNCED_TABLE_NAMES.map((name) => [name, [...tables[name]].sort((a, b) => String(a.id).localeCompare(String(b.id)))]),
  );
}

describe('CSV export', () => {
  test('one line per set, and the importer reads the file back', async () => {
    await saveWorkout('Push', BENCH, [[60, 10], [70, 8]]);
    await saveWorkout('Legs', SQUAT, [[100, 5]]);

    const csv = workoutsToCsv(exportRows(world.db), (id) => resolveExercise(id, [], 'en')?.name ?? id, 'kg');

    const lines = csv.trim().split(/\r?\n/);
    expect(lines).toHaveLength(1 + 3);
    const parsed = parseHevy(csv);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.workouts.map((w) => w.title).sort()).toEqual(['Legs', 'Push']);
    const push = parsed.workouts.find((w) => w.title === 'Push')!;
    expect(push.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 10], [70, 8]]);
  });

  test('a deleted workout is not exported', async () => {
    const id = await saveWorkout('Push', BENCH, [[60, 10]]);
    deleteWorkout(world.db, id);
    expect(exportRows(world.db)).toHaveLength(0);
  });

  test('measurements export with their unit', async () => {
    addMeasurement(world.db, { kind: 'weight', value: 80.5, note: 'matin' });
    const csv = measurementsToCsv(exportMeasurements(world.db));
    const [header, row] = csv.trim().split(/\r?\n/);
    expect(header).toBe('kind,value,unit,measured_at,note');
    expect(row!.startsWith('weight,80.5,kg,')).toBe(true);
    expect(row!.endsWith(',matin')).toBe(true);
  });
});

describe('backup and restore on a new phone', () => {
  test('every row comes back identical, and records are rebuilt', async () => {
    const workoutId = await saveWorkout('Push', BENCH, [[60, 10], [80, 5]]);
    const routine = createRoutine(world.db, { title: 'Push A' });
    setRoutineExercises(world.db, routine.id, [
      { exerciseId: BENCH, position: 0, sets: [{ position: 0, setType: 'N', targetRepsMin: 8, targetRepsMax: 8, targetWeightKg: 60 }] },
    ]);
    addMeasurement(world.db, { kind: 'weight', value: 80 });

    // The file travels as JSON (Drive, or the manual export).
    const file = JSON.stringify(snapshot(world.db, 'old-phone'));

    const newPhone = createTestDb();
    const remote = parseBackup(file);
    expect(isEmptyBackup(remote)).toBe(false);
    const merged = mergeTables(snapshot(newPhone, 'new-phone'), remote, { localOnboarded: false });
    const { touchedExerciseIds } = applyMerge(newPhone, merged);

    expect(rowsOf(newPhone)).toEqual(rowsOf(world.db));
    expect(touchedExerciseIds).toContain(BENCH);
    expect(getWorkout(newPhone, workoutId)!.exercises[0]!.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 10], [80, 5]]);
    expect(getRoutine(newPhone, routine.id)!.title).toBe('Push A');
    // Records are derived data: not in the file, recomputed after the restore.
    expect(getBests(newPhone, BENCH).maxWeightKg).toBe(80);
  });

  test('restoring twice changes nothing the second time', async () => {
    await saveWorkout('Push', BENCH, [[60, 10]]);
    const remote = parseBackup(JSON.stringify(snapshot(world.db, 'old-phone')));
    const newPhone = createTestDb();
    applyMerge(newPhone, mergeTables(snapshot(newPhone, 'new-phone'), remote, { localOnboarded: false }));

    const again = mergeTables(snapshot(newPhone, 'new-phone'), remote, { localOnboarded: true });

    expect(Object.values(again.changedIds).flat()).toEqual([]);
  });

  test('a file that is not a backup is refused', () => {
    expect(() => parseBackup('not json')).toThrow(BackupFormatError);
    expect(() => parseBackup(JSON.stringify({ schemaVersion: 99 }))).toThrow(BackupFormatError);
  });

  test('a fresh install produces an empty backup', () => {
    expect(isEmptyBackup(snapshot(createTestDb(), 'new-phone'))).toBe(true);
  });
});

describe('two phones, one history', () => {
  test('each phone keeps what only it has; the later edit of a shared workout wins', async () => {
    const shared = await saveWorkout('Push', BENCH, [[60, 10]]);

    // The second phone starts as a copy of the first.
    const phoneB = createTestDb();
    applyMerge(phoneB, mergeTables(snapshot(phoneB, 'b'), snapshot(world.db, 'a'), { localOnboarded: false }));

    // Phone A logs a new workout, then phone B renames the shared one later.
    const onlyOnA = await saveWorkout('Legs', SQUAT, [[100, 5]]);
    advance({ hours: 1 });
    updateWorkout(phoneB, shared, { title: 'Push (lourd)' });

    // Sync both ways.
    applyMerge(world.db, mergeTables(snapshot(world.db, 'a'), snapshot(phoneB, 'b'), { localOnboarded: true }));
    applyMerge(phoneB, mergeTables(snapshot(phoneB, 'b'), snapshot(world.db, 'a'), { localOnboarded: true }));

    for (const db of [world.db, phoneB]) {
      expect(listWorkouts(db).map((w) => w.id).sort()).toEqual([shared, onlyOnA].sort());
      expect(getWorkout(db, shared)!.title).toBe('Push (lourd)');
    }
    expect(rowsOf(phoneB)).toEqual(rowsOf(world.db));
  });

  test('a deletion on one phone reaches the other and stays a soft delete', async () => {
    const id = await saveWorkout('Push', BENCH, [[60, 10]]);
    const phoneB = createTestDb();
    applyMerge(phoneB, mergeTables(snapshot(phoneB, 'b'), snapshot(world.db, 'a'), { localOnboarded: false }));

    advance({ hours: 1 });
    deleteWorkout(world.db, id);
    applyMerge(phoneB, mergeTables(snapshot(phoneB, 'b'), snapshot(world.db, 'a'), { localOnboarded: true }));

    expect(listWorkouts(phoneB)).toHaveLength(0);
    expect(getBests(phoneB, BENCH).maxWeightKg ?? null).toBeNull();
    const row = phoneB.select().from(world.schema.workouts).all()[0]!;
    expect(row.id).toBe(id);
    expect(row.deletedAt).not.toBeNull();
  });
});
