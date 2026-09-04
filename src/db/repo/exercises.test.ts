import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as exercisesRepo from './exercises';
import * as workoutsRepo from './workouts';

describe('exercises', () => {
  test('create, update, archive hidden from list but measureTypeOf still resolves', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'My Curl',
      measureType: 'weight_reps',
      primaryMuscle: 'biceps',
      equipment: 'halteres',
    });
    expect(ex.name).toBe('My Curl');
    exercisesRepo.updateCustomExercise(db, ex.id, { name: 'My Curl 2' });
    const listed = exercisesRepo.listCustomExercises(db);
    expect(listed[0]!.name).toBe('My Curl 2');
    exercisesRepo.archiveCustomExercise(db, ex.id);
    expect(exercisesRepo.listCustomExercises(db).length).toBe(0);
    expect(exercisesRepo.listCustomExercises(db, { includeArchived: true }).length).toBe(1);
    // measureTypeOf still resolves archived
    expect(exercisesRepo.measureTypeOf(db, ex.id)).toBe('weight_reps');
    exercisesRepo.unarchiveCustomExercise(db, ex.id);
    expect(exercisesRepo.listCustomExercises(db).length).toBe(1);
  });

  test('getCustomExercise returns the row, null when missing', () => {
    const db = createTestDb();
    expect(exercisesRepo.getCustomExercise(db, 'missing')).toBeNull();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'My Curl',
      measureType: 'weight_reps',
      primaryMuscle: 'biceps',
      equipment: 'halteres',
    });
    expect(exercisesRepo.getCustomExercise(db, ex.id)?.name).toBe('My Curl');
  });

  test('measureTypeOf catalogue vs custom vs fallback', () => {
    const db = createTestDb();
    // Known catalog id
    expect(exercisesRepo.measureTypeOf(db, 'abduction-elastique')).toBeDefined();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Cardio Test',
      measureType: 'cardio',
      primaryMuscle: 'cardio',
      equipment: 'autre',
    });
    expect(exercisesRepo.measureTypeOf(db, ex.id)).toBe('cardio');
    expect(exercisesRepo.measureTypeOf(db, 'nonexistent-xyz')).toBe('weight_reps');
  });

  test('prefs get/set', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Pref',
      measureType: 'weight_reps',
      primaryMuscle: 'pectoraux',
      equipment: 'barre',
    });
    expect(exercisesRepo.getExercisePrefs(db, ex.id)).toBeNull();
    const p = exercisesRepo.setExercisePrefs(db, ex.id, { note: 'hello', restSeconds: 90, barKg: 20 });
    expect(p.note).toBe('hello');
    expect(p.restSeconds).toBe(90);
    const p2 = exercisesRepo.setExercisePrefs(db, ex.id, { note: 'world' });
    expect(p2.note).toBe('world');
    expect(p2.restSeconds).toBe(90); // kept
  });

  test('usageStats frequency and recency', () => {
    const db = createTestDb();
    const exA = exercisesRepo.createCustomExercise(db, { name: 'A', measureType: 'weight_reps', primaryMuscle: 'pectoraux', equipment: 'barre' });
    const exB = exercisesRepo.createCustomExercise(db, { name: 'B', measureType: 'weight_reps', primaryMuscle: 'dos', equipment: 'barre' });
    const now = Date.now();
    const w1 = workoutsRepo.startWorkout(db, { title: 'W1', startedAt: now - 2 * 86_400_000 });
    const we1 = workoutsRepo.addWorkoutExercise(db, w1.id, exA.id);
    workoutsRepo.addSet(db, we1.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w1.id, { endedAt: now - 2 * 86_400_000 + 1000 });
    const w2 = workoutsRepo.startWorkout(db, { title: 'W2', startedAt: now - 1 * 86_400_000 });
    const we2 = workoutsRepo.addWorkoutExercise(db, w2.id, exA.id);
    workoutsRepo.addSet(db, we2.id, { weightKg: 85, reps: 8, completed: true } as never);
    const we2b = workoutsRepo.addWorkoutExercise(db, w2.id, exB.id);
    workoutsRepo.addSet(db, we2b.id, { weightKg: 60, reps: 10, completed: true } as never);
    workoutsRepo.finishWorkout(db, w2.id, { endedAt: now - 1 * 86_400_000 + 1000 });
    const stats = exercisesRepo.usageStats(db);
    expect(stats.frequency[exA.id]).toBe(2);
    expect(stats.frequency[exB.id]).toBe(1);
    expect((stats.recency[exA.id] ?? 0) >= (stats.recency[exB.id] ?? 0)).toBe(true);
    // Old workout >180 days not counted in frequency but recency still?
    workoutsRepo.insertCompletedWorkout(db, {
      workout: { title: 'Old', startedAt: now - 200 * 86_400_000, endedAt: now - 200 * 86_400_000 + 1000 },
      exercises: [{ exerciseId: exB.id, position: 0, sets: [{ weightKg: 50, reps: 10, completed: true } as never] }],
    });
    const stats2 = exercisesRepo.usageStats(db);
    // exB frequency still 1 (old not counted) but recency still max of recent (w2) > old
    expect(stats2.frequency[exB.id]).toBe(1);
  });
});
