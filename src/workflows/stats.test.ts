// Journey 10 — the numbers on the profile: a known month of training must
// give exactly the totals, weeks, calendar days, streak and muscle split a
// person would compute by hand.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { at, releaseClock, resetWorld, world } from './harness';

const { getCatalogExercise } = await import('@/catalog/index');
const { calendarDays, historyByMonth, muscleSplit, totals, weeklyStats } = await import('@/db/repo/stats');
const { deleteWorkout } = await import('@/db/repo/workouts');
const { listRecords, recentRecords } = await import('@/db/repo/records');
const { computeStreak, currentWeekProgress } = await import('@/domain/streak');

const BENCH = 'developpe-couche-barre';
const SQUAT = 'squat-barre';
const HOUR = 3600_000;

/** Local time on a day of January 2026 (the 5th is a Monday). */
const jan = (day: number, hour = 18) => new Date(2026, 0, day, hour, 0, 0).getTime();

beforeEach(resetWorld);
afterAll(releaseClock);

/** Logs a one-hour workout that started at `start`: `sets` working sets of weight × reps. */
async function train(start: number, exerciseId: string, weightKg: number, reps: number, sets: number): Promise<string> {
  at(start);
  await world.act().startEmpty();
  await world.act().addExercises([exerciseId]);
  for (let n = 0; n < sets; n++) {
    const block = world.workout()!.exercises[0]!;
    if (n > 0) await world.act().addSet(block.id);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[n]!.id, { weightKg, reps });
  }
  const id = world.workout()!.id;
  at(start + HOUR);
  await world.act().finish();
  return id;
}

/**
 * Week of 5 Jan: Mon bench 3 × 10 @ 60, Wed squat 3 × 5 @ 100, Fri bench 3 × 8 @ 65.
 * Week of 12 Jan: Mon squat 2 × 5 @ 105, Thu bench 1 × 5 @ 70.
 * Week of 19 Jan: Tue bench 2 × 10 @ 60.
 */
async function trainJanuary() {
  return {
    w1a: await train(jan(5), BENCH, 60, 10, 3),
    w1b: await train(jan(7), SQUAT, 100, 5, 3),
    w1c: await train(jan(9), BENCH, 65, 8, 3),
    w2a: await train(jan(12), SQUAT, 105, 5, 2),
    w2b: await train(jan(15), BENCH, 70, 5, 1),
    w3a: await train(jan(20), BENCH, 60, 10, 2),
  };
}

const VOLUME = {
  week1: 3 * 600 + 3 * 500 + 3 * 520,
  week2: 2 * 525 + 350,
  week3: 2 * 600,
};

describe('totals and weeks', () => {
  test('totals add up every completed workout', async () => {
    await trainJanuary();
    expect(totals(world.db)).toEqual({
      workouts: 6,
      volumeKg: VOLUME.week1 + VOLUME.week2 + VOLUME.week3,
      durationS: 6 * 3600,
    });
  });

  test('weekly stats: sessions, duration, volume and reps per week, oldest first', async () => {
    await trainJanuary();
    at(jan(21));
    const weeks = weeklyStats(world.db, { weeks: 3, weekStart: 'monday' });

    expect(weeks.map((w) => w.sessions)).toEqual([3, 2, 1]);
    expect(weeks.map((w) => w.volumeKg)).toEqual([VOLUME.week1, VOLUME.week2, VOLUME.week3]);
    expect(weeks.map((w) => w.reps)).toEqual([30 + 15 + 24, 10 + 5, 20]);
    expect(weeks.map((w) => w.durationS)).toEqual([3 * 3600, 2 * 3600, 3600]);
    expect(new Date(weeks[0]!.start).getDate()).toBe(5);
  });

  test('a week that starts on Sunday groups the same workouts differently', async () => {
    await train(jan(10, 10), BENCH, 60, 10, 1); // Saturday
    await train(jan(11, 10), BENCH, 60, 10, 1); // Sunday
    at(jan(11, 20));
    expect(weeklyStats(world.db, { weeks: 2, weekStart: 'monday' }).map((w) => w.sessions)).toEqual([0, 2]);
    expect(weeklyStats(world.db, { weeks: 2, weekStart: 'sunday' }).map((w) => w.sessions)).toEqual([1, 1]);
  });

  test('a deleted workout leaves every number', async () => {
    const ids = await trainJanuary();
    deleteWorkout(world.db, ids.w3a);
    at(jan(21));

    expect(totals(world.db).workouts).toBe(5);
    expect(weeklyStats(world.db, { weeks: 3, weekStart: 'monday' }).map((w) => w.sessions)).toEqual([3, 2, 0]);
    expect(calendarDays(world.db, { from: jan(1, 0), to: jan(31, 23) })).toHaveLength(5);
  });

  test('a workout in progress counts for nothing yet', async () => {
    at(jan(5));
    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 60, reps: 10 });
    expect(totals(world.db)).toEqual({ workouts: 0, volumeKg: 0, durationS: 0 });
    expect(calendarDays(world.db, { from: jan(1, 0), to: jan(31, 23) })).toEqual([]);
  });
});

describe('calendar and history', () => {
  test('one calendar entry per training day, with its volume', async () => {
    await trainJanuary();
    const days = calendarDays(world.db, { from: jan(1, 0), to: jan(31, 23) });
    expect(days.map((d) => d.day)).toEqual(['2026-01-05', '2026-01-07', '2026-01-09', '2026-01-12', '2026-01-15', '2026-01-20']);
    expect(days[0]).toEqual({ day: '2026-01-05', workouts: 1, volumeKg: 1800 });
  });

  test('two workouts the same day are one calendar day', async () => {
    await train(jan(5, 8), BENCH, 60, 10, 1);
    await train(jan(5, 19), SQUAT, 100, 5, 1);
    expect(calendarDays(world.db, { from: jan(1, 0), to: jan(31, 23) })).toEqual([{ day: '2026-01-05', workouts: 2, volumeKg: 1100 }]);
  });

  test('history groups by month, newest first', async () => {
    await train(new Date(2025, 11, 30, 18).getTime(), BENCH, 60, 10, 1);
    await trainJanuary();
    const months = historyByMonth(world.db);
    expect(months.map((m) => [m.month, m.sessions])).toEqual([
      ['2026-01', 6],
      ['2025-12', 1],
    ]);
    expect(months[0]!.workouts[0]!.startedAt).toBe(jan(20));
  });
});

describe('streak', () => {
  test('weeks that reach the goal in a row, the current one included once reached', async () => {
    await trainJanuary();
    const times = world.db.select().from(world.schema.workouts).all().map((w) => w.startedAt);

    // Goal 2 per week: weeks 1 and 2 reached; on Wed 21 Jan week 3 has one session.
    expect(computeStreak(times, 2, jan(21), 'monday')).toBe(2);
    expect(currentWeekProgress(times, 2, jan(21), 'monday').done).toBe(1);
    // Goal 3 per week: only week 1 reached it, and week 2 broke the run.
    expect(computeStreak(times, 3, jan(21), 'monday')).toBe(0);
  });
});

describe('muscles and records', () => {
  test('the split counts working sets per muscle', async () => {
    await trainJanuary();
    const split = muscleSplit(world.db, { muscleOf: (id) => getCatalogExercise(id)?.m ?? null });
    expect(split.total).toBe(3 + 3 + 3 + 2 + 1 + 2);
    expect(split.byMuscle.pectoraux).toBe(9);
    expect(split.byMuscle.quadriceps).toBe(5);
    expect(split.byGroup.jambes).toBe(5);
  });

  test('records follow the history: heaviest bench, heaviest squat, and where they were set', async () => {
    const ids = await trainJanuary();
    const benchMax = listRecords(world.db, { exerciseId: BENCH }).find((r) => r.kind === 'max_weight')!;
    const squatMax = listRecords(world.db, { exerciseId: SQUAT }).find((r) => r.kind === 'max_weight')!;
    expect([benchMax.value, benchMax.workoutId]).toEqual([70, ids.w2b]);
    expect([squatMax.value, squatMax.workoutId]).toEqual([105, ids.w2a]);
    expect(recentRecords(world.db, 3).length).toBe(3);
  });
});
