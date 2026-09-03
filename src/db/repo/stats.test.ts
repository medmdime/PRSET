import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import {
  calendarDays,
  historyByMonth,
  muscleSplit,
  topExercisesForMuscle,
  totals,
  weeklyStats,
  weightSeries,
} from './stats';
import * as exercisesRepo from './exercises';
import * as measurementsRepo from './measurements';
import * as workoutsRepo from './workouts';
import type { Muscle } from '@/domain/enums';
import { weekKey } from '@/domain/streak';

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

// 3 weeks of workouts (local Mondays), warm-ups, an unvalidated set, a soft-deleted workout.
function seedThreeWeeks() {
  const db = createTestDb();
  const bench = exercisesRepo.createCustomExercise(db, {
    name: 'Bench',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const squat = exercisesRepo.createCustomExercise(db, {
    name: 'Squat',
    measureType: 'weight_reps',
    primaryMuscle: 'quadriceps',
    equipment: 'barre',
  });
  const pull = exercisesRepo.createCustomExercise(db, {
    name: 'Pull',
    measureType: 'weight_reps',
    primaryMuscle: 'dos',
    equipment: 'poulie',
  });
  const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h, 0, 0, 0).getTime();
  const H = 3_600_000;

  // Current week: Monday 2026-08-10, 3 × 80×8 working + 1 warm-up + 1 uncompleted.
  const tA = at(2026, 8, 10);
  const wA = workoutsRepo.startWorkout(db, { title: 'A', startedAt: tA });
  const weA = workoutsRepo.addWorkoutExercise(db, wA.id, bench.id);
  for (let i = 0; i < 3; i++) workoutsRepo.addSet(db, weA.id, { weightKg: 80, reps: 8, completed: true } as never);
  workoutsRepo.addSet(db, weA.id, { weightKg: 60, reps: 8, completed: true, setType: 'W' } as never);
  workoutsRepo.addSet(db, weA.id, { weightKg: 80, reps: 8, completed: false } as never);
  workoutsRepo.finishWorkout(db, wA.id, { endedAt: tA + H });

  // Previous week: Monday 2026-08-03, 2 × 100×5.
  const tB = at(2026, 8, 3);
  const wB = workoutsRepo.startWorkout(db, { title: 'B', startedAt: tB });
  const weB = workoutsRepo.addWorkoutExercise(db, wB.id, squat.id);
  for (let i = 0; i < 2; i++) workoutsRepo.addSet(db, weB.id, { weightKg: 100, reps: 5, completed: true } as never);
  workoutsRepo.finishWorkout(db, wB.id, { endedAt: tB + 1_800_000 });

  // Two weeks ago: Monday 2026-07-27, 1 × 50×10 (pull) + 1 × 80×8 (bench).
  const tC = at(2026, 7, 27);
  const wC = workoutsRepo.startWorkout(db, { title: 'C', startedAt: tC });
  const weC1 = workoutsRepo.addWorkoutExercise(db, wC.id, pull.id);
  workoutsRepo.addSet(db, weC1.id, { weightKg: 50, reps: 10, completed: true } as never);
  const weC2 = workoutsRepo.addWorkoutExercise(db, wC.id, bench.id);
  workoutsRepo.addSet(db, weC2.id, { weightKg: 80, reps: 8, completed: true } as never);
  workoutsRepo.finishWorkout(db, wC.id, { endedAt: tC + 900_000 });

  // Soft-deleted workout in the previous week: must be ignored everywhere.
  const tD = at(2026, 8, 5);
  const wD = workoutsRepo.startWorkout(db, { title: 'D', startedAt: tD });
  const weD = workoutsRepo.addWorkoutExercise(db, wD.id, bench.id);
  workoutsRepo.addSet(db, weD.id, { weightKg: 100, reps: 10, completed: true } as never);
  workoutsRepo.finishWorkout(db, wD.id, { endedAt: tD + H });
  workoutsRepo.deleteWorkout(db, wD.id);

  const now = new Date(2026, 7, 10, 12, 0, 0, 0).getTime();
  const muscleOf = (id: string): Muscle | null => {
    if (id === bench.id) return 'pectoraux';
    if (id === squat.id) return 'quadriceps';
    if (id === pull.id) return 'dos';
    return null;
  };
  return { db, bench, squat, pull, now, muscleOf, tA, tB, tC };
}

describe('weeklyStats', () => {
  test('warm-ups, unvalidated sets and soft-deleted workouts are excluded', () => {
    const { db, now } = seedThreeWeeks();
    const weeks = weeklyStats(db, { weeks: 3, weekStart: 'monday', now });
    expect(weeks.map((w) => w.sessions)).toEqual([1, 1, 1]);
    // C: 500 + 640 · B: 1000 · A: 3 × 640 (warm-up 480 and uncompleted excluded)
    expect(weeks.map((w) => w.volumeKg)).toEqual([1140, 1000, 1920]);
    expect(weeks.map((w) => w.reps)).toEqual([18, 10, 24]);
    expect(weeks.map((w) => w.durationS)).toEqual([900, 1800, 3600]);
  });

  test('weeks respect weekStart', () => {
    const { db, now } = seedThreeWeeks();
    const monday = weeklyStats(db, { weeks: 3, weekStart: 'monday', now });
    const sunday = weeklyStats(db, { weeks: 3, weekStart: 'sunday', now });
    // Same data, same totals — only the bucket keys move.
    expect(monday.map((w) => w.sessions)).toEqual([1, 1, 1]);
    expect(sunday.map((w) => w.sessions)).toEqual([1, 1, 1]);
    expect(sunday[2]!.key).toBe(weekKey(now, 'sunday'));
    expect(monday[2]!.key).toBe(weekKey(now, 'monday'));
  });

  test('a Sunday workout lands in different weeks for sunday vs monday start', () => {
    const db = createTestDb();
    const ex = exercisesRepo.createCustomExercise(db, {
      name: 'Bench',
      measureType: 'weight_reps',
      primaryMuscle: 'pectoraux',
      equipment: 'barre',
    });
    // Sunday 2026-08-09 10:00 local.
    const t = new Date(2026, 7, 9, 10, 0, 0, 0).getTime();
    const w = workoutsRepo.startWorkout(db, { title: 'S', startedAt: t });
    const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
    workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
    workoutsRepo.finishWorkout(db, w.id, { endedAt: t + 600_000 });
    const now = new Date(2026, 7, 10, 12, 0, 0, 0).getTime();
    const monday = weeklyStats(db, { weeks: 2, weekStart: 'monday', now });
    const sunday = weeklyStats(db, { weeks: 2, weekStart: 'sunday', now });
    // Monday start: Sunday belongs to the previous week. Sunday start: to the current week.
    expect(monday.map((x) => x.sessions)).toEqual([1, 0]);
    expect(sunday.map((x) => x.sessions)).toEqual([0, 1]);
  });
});

describe('muscleSplit', () => {
  test('totals equal the number of working sets, grouped by donut group', () => {
    const { db, muscleOf } = seedThreeWeeks();
    const split = muscleSplit(db, { muscleOf });
    // A: 3 bench · B: 2 squat · C: 1 pull + 1 bench (warm-up + uncompleted excluded, deleted ignored)
    expect(split.byMuscle['pectoraux']).toBe(4);
    expect(split.byMuscle['quadriceps']).toBe(2);
    expect(split.byMuscle['dos']).toBe(1);
    expect(split.total).toBe(7);
    expect(split.byGroup['pectoraux']).toBe(4);
    expect(split.byGroup['jambes']).toBe(2);
    expect(split.byGroup['dos']).toBe(1);
    const sum = Object.values(split.byMuscle).reduce((a, b) => a + b, 0);
    expect(sum).toBe(split.total);
  });

  test('topExercisesForMuscle returns the top 3 by working sets', () => {
    const { db, bench, muscleOf } = seedThreeWeeks();
    const top = topExercisesForMuscle(db, { muscleOf, muscle: 'pectoraux', limit: 3 });
    expect(top[0]).toEqual({ exerciseId: bench.id, sets: 4 });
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

describe('weightSeries', () => {
  test('returns oldest-first points filtered by since', () => {
    const { db } = seedThreeWeeks();
    const t1 = new Date(2026, 6, 1, 8, 0).getTime();
    const t2 = new Date(2026, 6, 15, 8, 0).getTime();
    const t3 = new Date(2026, 7, 5, 8, 0).getTime();
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 80, measuredAt: t1 });
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 79, measuredAt: t2 });
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 78.4, measuredAt: t3 });
    expect(weightSeries(db, {})).toEqual([
      { t: t1, v: 80 },
      { t: t2, v: 79 },
      { t: t3, v: 78.4 },
    ]);
    expect(weightSeries(db, { since: t2 })).toHaveLength(2);
  });
});
