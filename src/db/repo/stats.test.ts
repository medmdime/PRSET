import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { calendarDays, historyByMonth, totals } from './stats';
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

describe('calendarDays (T-055)', () => {
  test('groups completed workouts by day, ignores active/deleted/out-of-range', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Bench',
      measureType: 'weight_reps',
      primaryMuscle: 'pectoraux',
      equipment: 'barre',
    });
    const day1 = new Date(2026, 7, 10, 18, 0).getTime();
    const day2 = new Date(2026, 7, 11, 18, 0).getTime();
    const seed = (title: string, at: number, vol: number) => {
      const w = workoutsRepo.startWorkout(db, { title, startedAt: at });
      const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
      workoutsRepo.addSet(db, we.id, { weightKg: vol, reps: 1, completed: true } as never);
      workoutsRepo.finishWorkout(db, w.id, { endedAt: at + 3_600_000 });
    };
    seed('A', day1, 100);
    seed('B', day1 + 3_600_000, 50);
    seed('C', day2, 200);
    // Active workout is ignored.
    workoutsRepo.startWorkout(db, { title: 'Active', startedAt: day2 + 1000 });
    const days = calendarDays(db, { from: day1 - 1000, to: day2 + 86_400_000 });
    expect(days.find((d) => d.day === '2026-08-10')).toMatchObject({ workouts: 2, volumeKg: 150 });
    expect(days.find((d) => d.day === '2026-08-11')).toMatchObject({ workouts: 1, volumeKg: 200 });
    // Out-of-range window excludes everything.
    expect(calendarDays(db, { from: 0, to: 1000 })).toEqual([]);
  });
});

describe('historyByMonth (T-055)', () => {
  test('groups by month newest first with counts, volume and pagination', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Bench',
      measureType: 'weight_reps',
      primaryMuscle: 'pectoraux',
      equipment: 'barre',
    });
    const seed = (title: string, at: number, vol: number) => {
      const w = workoutsRepo.startWorkout(db, { title, startedAt: at });
      const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
      workoutsRepo.addSet(db, we.id, { weightKg: vol, reps: 1, completed: true } as never);
      workoutsRepo.finishWorkout(db, w.id, { endedAt: at + 1000 });
    };
    seed('Aug1', new Date(2026, 7, 5, 12).getTime(), 100);
    seed('Aug2', new Date(2026, 7, 20, 12).getTime(), 200);
    seed('Jul1', new Date(2026, 6, 15, 12).getTime(), 300);
    const pages = historyByMonth(db, { limit: 1 });
    expect(pages).toHaveLength(1);
    expect(pages[0]!.month).toBe('2026-08');
    expect(pages[0]!.sessions).toBe(2);
    expect(pages[0]!.volumeKg).toBe(300);
    const before = new Date(2026, 7, 1, 12).getTime();
    const older = historyByMonth(db, { limit: 6, before });
    expect(older.map((m) => m.month)).toEqual(['2026-07']);
    expect(older[0]!.workouts).toHaveLength(1);
  });
});
