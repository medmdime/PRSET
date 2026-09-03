import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { totals } from './stats';
import * as exercisesRepo from './exercises';
import * as workoutsRepo from './workouts';

describe('totals', () => {
  test('counts completed non-deleted workouts with volume and duration', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Bench',
      measureType: 'weight_reps',
      primaryMuscle: 'pectoraux',
      equipment: 'barre',
    });

    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: 0 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, ex.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: 3_600_000 });

    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: 10_000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, ex.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 60, reps: 10, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: 1_810_000 });

    // Deleted completed workout is not counted.
    const w3 = workoutsRepo.startWorkout(db, { title: 'W3', startedAt: 20_000 });
    const we3 = workoutsRepo.addWorkoutExercise(db, w3.id, ex.id);
    workoutsRepo.addSet(db, we3.id, { weightKg: 100, reps: 5, completed: true } as never);
    workoutsRepo.finishWorkout(db, w3.id, { endedAt: 3_620_000 });
    workoutsRepo.deleteWorkout(db, w3.id);

    // Active workout is not counted.
    workoutsRepo.startWorkout(db, { title: 'Active' });

    const t = totals(db);
    expect(t.workouts).toBe(2);
    expect(t.volumeKg).toBe(640 + 600);
    expect(t.durationS).toBe(3600 + 1800);
  });

  test('empty database totals zero', () => {
    const db = createTestDb();
    expect(totals(db)).toEqual({ workouts: 0, volumeKg: 0, durationS: 0 });
  });
});
