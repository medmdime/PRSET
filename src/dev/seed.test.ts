import { describe, expect, test } from 'bun:test';

import { getProgram } from '@/catalog/programs';
import { createTestDb } from '@/db/test-db';
import { addMeasurement, listMeasurements } from '@/db/repo/measurements';
import { listRecords } from '@/db/repo/records';
import { createRoutine, listRoutines } from '@/db/repo/routines';
import { insertCompletedWorkout, listWorkouts } from '@/db/repo/workouts';

import { applySeed, buildSeedPlan, countSeededRows, wipeSeed } from './seed';

const NOW = Date.UTC(2026, 7, 15, 18, 0, 0);

describe('buildSeedPlan', () => {
  test('14 workouts over 8 weeks, real PPL names, trend measurements, goal, program', () => {
    const plan = buildSeedPlan(NOW);
    expect(plan.workouts.length).toBe(14);
    const daysAgo = plan.workouts.map((w) => Math.round((NOW - w.startedAt) / 86_400_000));
    expect(Math.max(...daysAgo)).toBeLessThanOrEqual(56);
    expect(plan.folderName).toBe('PPL');
    expect(plan.routines.map((r) => r.title)).toEqual(['Push', 'Pull', 'Legs']);
    for (const routine of plan.routines) {
      expect(routine.note).toBeNull();
      expect(routine.exercises.length).toBeGreaterThanOrEqual(4);
      expect(routine.exercises.length).toBeLessThanOrEqual(6);
    }
    for (const workout of plan.workouts) {
      // Workouts are titled by their routine, with plain untagged notes.
      expect(workout.title).toBe(workout.routineTitle);
      expect(['Push', 'Pull', 'Legs']).toContain(workout.title);
      expect(workout.exercises.length).toBeGreaterThanOrEqual(4);
      for (const ex of workout.exercises) {
        expect(ex.sets.length).toBeGreaterThanOrEqual(3);
      }
    }
    // One workout carries a note and a superset.
    expect(plan.workouts.filter((w) => w.description).length).toBe(1);
    expect(plan.workouts.flatMap((w) => w.exercises).filter((e) => e.supersetGroup != null).length).toBeGreaterThan(0);
    expect(plan.workouts.flatMap((w) => w.exercises).filter((e) => e.note).length).toBeGreaterThan(0);
    expect(plan.workouts.find((w) => w.description)?.description).toBe('Evening session, felt strong');
    // Progressive overload on bench: latest session heavier than the oldest.
    const bench = (idx: number) => plan.workouts.filter((w) => w.routineTitle === 'Push')[idx]!.exercises[0]!.sets[0]!.weightKg;
    const pushes = plan.workouts.filter((w) => w.routineTitle === 'Push');
    expect(bench(pushes.length - 1)).toBeGreaterThan(bench(0));
    // 30 daily weigh-ins trending down + 2 waist entries.
    const weights = plan.measurements.filter((m) => m.kind === 'weight');
    expect(weights.length).toBe(30);
    expect(weights[0]!.value).toBeGreaterThan(weights[weights.length - 1]!.value);
    expect(plan.measurements.filter((m) => m.kind === 'waist').length).toBe(2);
    expect(plan.weightGoalKg).toBe(76);
    expect(getProgram(plan.program.programId)).toBeDefined();
  });
});

describe('applySeed / wipeSeed', () => {
  test('round-trip through the repositories with derived records', () => {
    const db = createTestDb();
    const counts = applySeed(db, buildSeedPlan(NOW));
    expect(counts).toEqual({ workouts: 14, routines: 4, measurements: 32 });
    expect(listWorkouts(db).length).toBe(14);
    expect(listWorkouts(db).every((w) => ['Push', 'Pull', 'Legs'].includes(w.title))).toBe(true);
    const routines = listRoutines(db, { includeArchived: true });
    expect(routines.length).toBe(4);
    expect(routines.map((r) => r.title).sort()).toEqual(['Full Body A', 'Legs', 'Pull', 'Push']);
    expect(listMeasurements(db, 'weight').length).toBe(30);
    expect(listMeasurements(db, 'waist').length).toBe(2);
    // The marker counts every seeded row (folder + routines + workouts + measurements).
    expect(countSeededRows()).toBe(1 + 4 + 14 + 32);
    // Progressive weights produced derived records.
    expect(listRecords(db, { exerciseId: 'developpe-couche-barre' }).length).toBeGreaterThan(0);
    expect(listRecords(db).length).toBeGreaterThan(0);

    const wiped = wipeSeed(db);
    expect(wiped).toEqual({ workouts: 14, routines: 4, measurements: 32, folders: 1 });
    expect(listWorkouts(db).length).toBe(0);
    expect(listRoutines(db, { includeArchived: true }).length).toBe(0);
    expect(listMeasurements(db, 'weight').length).toBe(0);
    expect(listMeasurements(db, 'waist').length).toBe(0);
    expect(listRecords(db).length).toBe(0);
    expect(countSeededRows()).toBe(0);
  });

  test('wipe deletes exactly the recorded ids, user rows survive', () => {
    const db = createTestDb();
    const userRoutine = createRoutine(db, { title: 'Push', note: null, folderId: null });
    const userWorkout = insertCompletedWorkout(db, { workout: { title: 'Push', startedAt: NOW }, exercises: [] });
    const userMeasurement = addMeasurement(db, { kind: 'weight', value: 80, measuredAt: NOW, note: null });

    applySeed(db, buildSeedPlan(NOW));
    expect(listWorkouts(db).length).toBe(15);
    const wiped = wipeSeed(db);
    expect(wiped).toEqual({ workouts: 14, routines: 4, measurements: 32, folders: 1 });

    expect(listWorkouts(db).map((w) => w.id)).toEqual([userWorkout.id]);
    expect(listRoutines(db, { includeArchived: true }).map((r) => r.id)).toEqual([userRoutine.id]);
    expect(listMeasurements(db, 'weight').map((m) => m.id)).toEqual([userMeasurement.id]);
    expect(countSeededRows()).toBe(0);
  });
});
