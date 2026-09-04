import { describe, expect, test } from 'bun:test';

import { getProgram } from '@/catalog/programs';
import { createTestDb } from '@/db/test-db';
import { listMeasurements } from '@/db/repo/measurements';
import { listRecords } from '@/db/repo/records';
import { listRoutines } from '@/db/repo/routines';
import { listWorkouts } from '@/db/repo/workouts';

import { applySeed, buildSeedPlan, SEED_TAG, wipeSeed } from './seed';

const NOW = Date.UTC(2026, 7, 15, 18, 0, 0);

describe('buildSeedPlan', () => {
  test('14 workouts over 8 weeks, 3 PPL routines, trend measurements, goal, program', () => {
    const plan = buildSeedPlan(NOW);
    expect(plan.workouts.length).toBe(14);
    const daysAgo = plan.workouts.map((w) => Math.round((NOW - w.startedAt) / 86_400_000));
    expect(Math.max(...daysAgo)).toBeLessThanOrEqual(56);
    expect(plan.folderName).toBe(`${SEED_TAG} PPL`);
    expect(plan.routines.map((r) => r.title)).toEqual([`${SEED_TAG} Push`, `${SEED_TAG} Pull`, `${SEED_TAG} Legs`]);
    for (const routine of plan.routines) {
      expect(routine.exercises.length).toBeGreaterThanOrEqual(4);
      expect(routine.exercises.length).toBeLessThanOrEqual(6);
    }
    for (const workout of plan.workouts) {
      expect(workout.exercises.length).toBeGreaterThanOrEqual(4);
      for (const ex of workout.exercises) {
        expect(ex.sets.length).toBeGreaterThanOrEqual(3);
      }
    }
    // One workout carries a note and a superset.
    expect(plan.workouts.filter((w) => w.description).length).toBe(1);
    expect(plan.workouts.flatMap((w) => w.exercises).filter((e) => e.supersetGroup != null).length).toBeGreaterThan(0);
    expect(plan.workouts.flatMap((w) => w.exercises).filter((e) => e.note).length).toBeGreaterThan(0);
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
    expect(listRoutines(db, { includeArchived: true }).length).toBe(4);
    expect(listMeasurements(db, 'weight').length).toBe(30);
    expect(listMeasurements(db, 'waist').length).toBe(2);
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
  });
});
