// Tests for the CSV export (ticket T-072): Hevy-compatible columns, W/N/F/D +
// superset + cardio coverage, kg-always semantics, and the backup JSON round
// trip through parseBackup (T-081 is done). The full workoutsToCsv → parseHevy
// round trip waits for T-071; until then the CSV is re-parsed with Papa and
// the set count/types are asserted to survive.

import { describe, expect, test } from 'bun:test';
import { format } from 'date-fns';
import Papa from 'papaparse';

import { createCustomExercise } from '@/db/repo/exercises';
import { addMeasurement, exportMeasurements } from '@/db/repo/measurements';
import { exportRows, insertCompletedWorkout } from '@/db/repo/workouts';
import { createTestDb } from '@/db/test-db';
import { parseBackup, serializeBackup } from '@/sync/format';
import type { Settings } from '@/store/settings';

import {
  exportFileName,
  MEASUREMENT_CSV_COLUMNS,
  measurementsToCsv,
  WORKOUT_CSV_COLUMNS,
  workoutsToCsv,
} from './csv';

const STARTED = new Date(2026, 7, 12, 18, 30, 0).getTime();
const ENDED = new Date(2026, 7, 12, 19, 35, 0).getTime();
const fmt = (t: number): string => format(t, "yyyy-MM-dd'T'HH:mm:ss");

function seedDb() {
  const db = createTestDb();
  const bench = createCustomExercise(db, {
    name: 'Développé couché',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const squat = createCustomExercise(db, {
    name: 'Squat, arrière',
    measureType: 'weight_reps',
    primaryMuscle: 'quadriceps',
    equipment: 'barre',
  });
  const curl = createCustomExercise(db, {
    name: 'Leg curl',
    measureType: 'weight_reps',
    primaryMuscle: 'ischio_jambiers',
    equipment: 'machine',
  });
  const run = createCustomExercise(db, {
    name: 'Course',
    measureType: 'cardio',
    primaryMuscle: 'cardio',
    equipment: 'autre',
  });
  insertCompletedWorkout(db, {
    workout: { title: 'Push A', description: 'Bonne séance', startedAt: STARTED, endedAt: ENDED },
    exercises: [
      {
        exerciseId: bench.id,
        position: 0,
        note: 'prise serrée',
        sets: [
          { setType: 'W', weightKg: 40, reps: 12 },
          { setType: 'N', weightKg: 80, reps: 8, rpe: 8 },
          { setType: 'F', weightKg: 80, reps: 6 },
          { setType: 'D', weightKg: 60, reps: 10 },
        ],
      },
      { exerciseId: squat.id, position: 1, supersetGroup: 1, sets: [{ setType: 'N', weightKg: 100, reps: 5 }] },
      { exerciseId: curl.id, position: 2, supersetGroup: 1, sets: [{ setType: 'N', weightKg: 30, reps: 12 }] },
      {
        exerciseId: run.id,
        position: 3,
        sets: [{ setType: 'N', distanceM: 5000, durationS: 1500 }],
      },
    ],
  });
  return { db, ids: { bench: bench.id, squat: squat.id, curl: curl.id, run: run.id } };
}

describe('workoutsToCsv', () => {
  test('one row per set with Hevy columns, quoting, superset and cardio', () => {
    const { db, ids } = seedDb();
    const rows = exportRows(db);
    expect(rows).toHaveLength(7);
    const byId: Record<string, string> = {
      [ids.bench]: 'Développé couché',
      [ids.squat]: 'Squat, arrière',
      [ids.curl]: 'Leg curl',
      [ids.run]: 'Course',
    };
    const resolveName = (id: string): string => byId[id]!;

    // Display unit must not change the exported values (columns say kg/km).
    const csv = workoutsToCsv(rows, resolveName, 'lb');
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe([...WORKOUT_CSV_COLUMNS].join(','));
    expect(lines).toHaveLength(8); // header + 7 sets

    const expected = [
      [...WORKOUT_CSV_COLUMNS].join(','),
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Développé couché,,prise serrée,0,warmup,40,12,,,`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Développé couché,,prise serrée,1,normal,80,8,,,8`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Développé couché,,prise serrée,2,failure,80,6,,,`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Développé couché,,prise serrée,3,dropset,60,10,,,`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,"Squat, arrière",1,,0,normal,100,5,,,`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Leg curl,1,,0,normal,30,12,,,`,
      `Push A,${fmt(STARTED)},${fmt(ENDED)},Bonne séance,Course,,,0,normal,,,5,1500,`,
    ].join('\r\n');
    expect(csv).toBe(expected);
  });

  test('re-parsing the CSV preserves the set count and types', () => {
    const { db, ids } = seedDb();
    const names: Record<string, string> = {
      [ids.bench]: 'Développé couché',
      [ids.squat]: 'Squat',
      [ids.curl]: 'Leg curl',
      [ids.run]: 'Course',
    };
    const csv = workoutsToCsv(exportRows(db), (id) => names[id]!, 'kg');
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
    expect(parsed.errors).toEqual([]);
    expect(parsed.data).toHaveLength(7);
    expect(parsed.data.map((r) => r['set_type']).sort()).toEqual(
      ['dropset', 'failure', 'normal', 'normal', 'normal', 'normal', 'warmup'].sort(),
    );
    expect(parsed.data.filter((r) => r['superset_id'] === '1')).toHaveLength(2);
    expect(parsed.data.find((r) => r['exercise_title'] === 'Course')?.['distance_km']).toBe('5');
  });
});

describe('measurementsToCsv', () => {
  test('kind,value,unit,measured_at,note with canonical units', () => {
    const db = createTestDb();
    const t = new Date(2026, 7, 10, 8, 0, 0).getTime();
    addMeasurement(db, { kind: 'weight', value: 80.5, measuredAt: t });
    addMeasurement(db, { kind: 'bodyfat', value: 15, measuredAt: t, note: 'pince' });
    addMeasurement(db, { kind: 'waist', value: 82, measuredAt: t });
    const csv = measurementsToCsv(exportMeasurements(db));
    expect(csv).toBe(
      [
        [...MEASUREMENT_CSV_COLUMNS].join(','),
        `weight,80.5,kg,${fmt(t)},`,
        `bodyfat,15,%,${fmt(t)},pince`,
        `waist,82,cm,${fmt(t)},`,
      ].join('\r\n'),
    );
  });
});

describe('exportFileName', () => {
  test('dated cache file names per kind', () => {
    const at = new Date(2026, 8, 4, 12, 0, 0).getTime();
    expect(exportFileName('workouts', at)).toBe('prset-workouts-2026-09-04.csv');
    expect(exportFileName('measurements', at)).toBe('prset-measurements-2026-09-04.csv');
    expect(exportFileName('backup', at)).toBe('prset-backup-2026-09-04.json');
  });
});

describe('backup JSON round trip', () => {
  test('serializeBackup parses back with parseBackup and schemaVersion 1', () => {
    const { db } = seedDb();
    const backup = serializeBackup(db, {
      appVersion: '0.1.0-test',
      deviceId: 'test-device',
      settings: {} as Settings,
      now: ENDED,
    });
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.deviceId).toBe('test-device');
    expect(parsed.tables.workouts.filter((r) => (r as { deletedAt: number | null }).deletedAt == null)).toHaveLength(1);
    expect(parsed.tables.workout_sets.filter((r) => (r as { deletedAt: number | null }).deletedAt == null)).toHaveLength(7);
  });
});
