import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as workoutsRepo from './workouts';
import * as exercisesRepo from './exercises';
import * as recordsRepo from './records';

function makeEx(db: ReturnType<typeof createTestDb>) {
  return exercisesRepo.createCustomExercise(db, {
    name: 'Bench',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
}

describe('records', () => {
  test('recomputing records never changes updatedAt of a workout (it is the sync clock)', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const stampOf = (id: string) => workoutsRepo.getWorkout(db, id)!.updatedAt;
    const before = stampOf(w1.id);
    const realNow = Date.now;
    try {
      // Later in time: a second workout of the same exercise is finished,
      // then records are rebuilt once more (restore, import, formula change).
      Date.now = () => before + 60_000;
      const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
      const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
      workoutsRepo.addSet(db, we2.id, { weightKg: 85, reps: 8, completed: true } as never);
      workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
      const afterFinish = stampOf(w2.id);
      Date.now = () => before + 120_000;
      recordsRepo.recomputeRecords(db, [ex.id]);
      expect(stampOf(w1.id)).toBe(before);
      expect(stampOf(w2.id)).toBe(afterFinish);
    } finally {
      Date.now = realNow;
    }
    // The derived counter itself is still right.
    expect(workoutsRepo.getWorkout(db, w1.id)!.prCount).toBeGreaterThan(0);
  });

  test('3 workouts increasing loads → listRecords shows latest with previousValue', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 85, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
    const w3 = workoutsRepo.startWorkout(db, { title: 'W3', startedAt: 5000 });
    const we3 = workoutsRepo.addWorkoutExercise(db, w3.id, ex.id);
    workoutsRepo.addSet(db, we3.id, { weightKg: 90, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w3.id, { endedAt: 6000 });

    const recs = recordsRepo.listRecords(db, { exerciseId: ex.id, kind: 'max_weight' });
    expect(recs.length).toBe(3);
    // latest should have previousValue 85
    const latest = recs.find((r) => r.value === 90)!;
    expect(latest.previousValue).toBe(85);
    const first = recs.find((r) => r.value === 80)!;
    expect(first.previousValue).toBeNull();
  });

  test('repsByWeightTable picks best weight per reps tier', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { weightKg: 85, reps: 5, completed: true } as never);
    workoutsRepo.addSet(db, we.id, { weightKg: 90, reps: 8, completed: true } as never); // better for 8
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const table = recordsRepo.repsByWeightTable(db, ex.id);
    const row8 = table.find((r) => r.reps === 8);
    expect(row8?.weightKg).toBe(90);
    const row5 = table.find((r) => r.reps === 5);
    expect(row5?.weightKg).toBe(85);
  });

  test('getBests excludes given workout', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 90, reps: 8, completed: true } as never);
    // not finished yet: getBests excluding w2 should be 80
    const bestsExcludeW2 = recordsRepo.getBests(db, ex.id, { excludeWorkoutId: w2.id });
    expect(bestsExcludeW2.maxWeightKg).toBe(80);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
    const bests = recordsRepo.getBests(db, ex.id);
    expect(bests.maxWeightKg).toBe(90);
    const bestsExW2 = recordsRepo.getBests(db, ex.id, { excludeWorkoutId: w2.id });
    expect(bestsExW2.maxWeightKg).toBe(80);
  });

  test('getBests returns achievedAt and workoutId provenance (spec 05.2 d)', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 90, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 4000 });
    const bests = recordsRepo.getBests(db, ex.id);
    expect(bests.maxWeightKg).toBe(90);
    expect(bests.maxWeightAt).toBe(3000);
    expect(bests.maxWeightWorkoutId).toBe(w2.id);
    expect(bests.e1rmWorkoutId).toBe(w2.id);
    expect(bests.sessionVolumeWorkoutId).toBe(w2.id);
  });

  test('recentRecords and listRecords filter', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    expect(recordsRepo.recentRecords(db, 5).length).toBeGreaterThan(0);
    expect(recordsRepo.listRecords(db, { workoutId: w.id }).length).toBeGreaterThan(0);
  });

  test('recomputeRecords hard-delete and rebuild', () => {
    const db = createTestDb();
    const ex = makeEx(db);
    const w = workoutsRepo.startWorkout(db, { title: 'W', startedAt: 1000 });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: 2000 });
    const countBefore = recordsRepo.listRecords(db).length;
    recordsRepo.recomputeRecords(db, [ex.id]);
    const countAfter = recordsRepo.listRecords(db).length;
    expect(countAfter).toBe(countBefore);
  });

  test('getBestsFor matches per-exercise getBests (batched, G-057)', () => {
    const db = createTestDb();
    const exA = makeEx(db);
    const exB = exercisesRepo.createCustomExercise(db, {
      name: 'Squat',
      measureType: 'weight_reps',
      primaryMuscle: 'quadriceps',
      equipment: 'barre',
    });
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 1000 });
    const weA1 = workoutsRepo.addWorkoutExercise(db, w1.id, exA.id);
    workoutsRepo.addSet(db, weA1.id, { weightKg: 80, reps: 8, completed: true } as never);
    const weB1 = workoutsRepo.addWorkoutExercise(db, w1.id, exB.id);
    workoutsRepo.addSet(db, weB1.id, { weightKg: 100, reps: 5, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 2000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 3000 });
    const weA2 = workoutsRepo.addWorkoutExercise(db, w2.id, exA.id);
    workoutsRepo.addSet(db, weA2.id, { weightKg: 90, reps: 8, completed: true } as never);

    const batched = recordsRepo.getBestsFor(db, [exA.id, exB.id], { excludeWorkoutId: w2.id });
    expect(batched[exA.id]).toEqual(recordsRepo.getBests(db, exA.id, { excludeWorkoutId: w2.id }));
    expect(batched[exB.id]).toEqual(recordsRepo.getBests(db, exB.id, { excludeWorkoutId: w2.id }));
    expect(batched[exA.id]?.maxWeightKg).toBe(80);
    expect(batched[exB.id]?.maxWeightKg).toBe(100);
    expect(recordsRepo.getBestsFor(db, [])).toEqual({});
  });
});
