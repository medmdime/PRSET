import { describe, expect, test } from 'bun:test';

import type { Workout, WorkoutSet } from '@/db/schema';
import type { SetType } from '@/domain/enums';

import { chartHeadline, distancePoints, e1rmPoints, maxRepsPoints, maxWeightPoints, pacePoints, volumePoints, withinPeriod, type HistoryEntry, type LinePoint } from './charts-data';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 8, 3, 12, 0, 0);

function workout(id: string, startedAt: number): Workout {
  return {
    id,
    title: `W ${id}`,
    description: null,
    startedAt,
    endedAt: startedAt + 3_600_000,
    status: 'completed',
    routineId: null,
    visibility: 'private',
    volumeKg: 0,
    setCount: 0,
    prCount: 0,
    stravaActivityId: null,
    stravaState: 'none',
    stravaAttempts: 0,
    stravaNextAttemptAt: null,
    importSource: null,
    createdAt: startedAt,
    updatedAt: startedAt,
    deletedAt: null,
    deviceId: 'test',
  } as Workout;
}

function set(over: Partial<WorkoutSet> & { setType: SetType }): WorkoutSet {
  return {
    id: Math.random().toString(36).slice(2),
    workoutExerciseId: 'we',
    position: 0,
    setType: over.setType,
    weightKg: over.weightKg ?? null,
    reps: over.reps ?? null,
    durationS: over.durationS ?? null,
    distanceM: over.distanceM ?? null,
    rpe: null,
    completed: over.completed ?? true,
    completedAt: over.completedAt ?? NOW,
    prFlags: [],
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    deviceId: 'test',
  };
}

function entry(id: string, startedAt: number, sets: WorkoutSet[]): HistoryEntry {
  return { workout: workout(id, startedAt), sets };
}

describe('charts-data', () => {
  test('withinPeriod keeps only entries after periodStart (3M)', () => {
    const inside = entry('a', NOW - 2 * 30 * DAY, [set({ setType: 'N', weightKg: 80, reps: 8 })]);
    const outside = entry('b', NOW - 4 * 30 * DAY, [set({ setType: 'N', weightKg: 80, reps: 8 })]);
    const res = withinPeriod([inside, outside], '3M', NOW);
    expect(res.map((e) => e.workout.id)).toEqual(['a']);
  });

  test('withinPeriod keeps everything for all', () => {
    const entries = [entry('a', NOW - 10 * 30 * DAY, [set({ setType: 'N' })]), entry('b', NOW, [set({ setType: 'N' })])];
    expect(withinPeriod(entries, 'all', NOW).length).toBe(2);
  });

  test('maxWeightPoints takes the heaviest set, warm-ups included', () => {
    const e = entry('a', NOW, [set({ setType: 'W', weightKg: 40, reps: 10 }), set({ setType: 'N', weightKg: 80, reps: 8 }), set({ setType: 'N', weightKg: 90, reps: 5 })]);
    expect(maxWeightPoints([e])[0]!.v).toBe(90);
  });

  test('e1rmPoints ignores warm-ups and reps > 12', () => {
    const e = entry('a', NOW, [
      set({ setType: 'W', weightKg: 100, reps: 5 }),
      set({ setType: 'N', weightKg: 80, reps: 8 }), // 80 × 1.2666 ≈ 101.33
      set({ setType: 'N', weightKg: 60, reps: 15 }), // capped out
    ]);
    expect(e1rmPoints([e])[0]!.v).toBeCloseTo(80 * (1 + 8 / 30), 5);
  });

  test('volumePoints excludes warm-ups', () => {
    const e = entry('a', NOW, [set({ setType: 'W', weightKg: 40, reps: 10 }), set({ setType: 'N', weightKg: 80, reps: 8 })]);
    expect(volumePoints([e])[0]!.v).toBe(640);
  });

  test('maxRepsPoints returns the highest reps in one set', () => {
    const e = entry('a', NOW, [set({ setType: 'N', weightKg: 80, reps: 8 }), set({ setType: 'N', weightKg: 60, reps: 12 })]);
    expect(maxRepsPoints([e])[0]!.v).toBe(12);
  });

  test('empty history yields empty points', () => {
    expect(e1rmPoints([])).toEqual([]);
    expect(maxWeightPoints([])).toEqual([]);
  });

  test('pacePoints returns total duration over total distance in min/km', () => {
    const e = entry('a', NOW, [
      set({ setType: 'N', distanceM: 2000, durationS: 600 }),
      set({ setType: 'N', distanceM: 1000, durationS: 300 }),
    ]);
    // 3000 m in 900 s = 5 min/km
    expect(pacePoints([e])[0]!.v).toBeCloseTo(5, 5);
    expect(distancePoints([e])[0]!.v).toBe(3000);
  });

  test('pacePoints ignores uncompleted sets and is 0 without distance', () => {
    const skipped = entry('a', NOW, [set({ setType: 'N', distanceM: 1000, durationS: 300, completed: false })]);
    expect(pacePoints([skipped])[0]!.v).toBe(0);
    const noDist = entry('b', NOW, [set({ setType: 'N', durationS: 300 })]);
    expect(pacePoints([noDist])[0]!.v).toBe(0);
  });

  test('chartHeadline takes the most recent point as current on an ascending series', () => {
    // History arrives newest-first; the headline must still read the right end.
    const points: LinePoint[] = [
      { t: NOW, v: 100, workoutId: 'c' },
      { t: NOW - DAY, v: 90, workoutId: 'b' },
      { t: NOW - 2 * DAY, v: 80, workoutId: 'a' },
    ];
    const head = chartHeadline(points)!;
    expect(head.current.workoutId).toBe('c');
    expect(head.current.v).toBe(100);
    expect(head.previous.v).toBe(80);
    expect(head.delta).toBe(20);
  });

  test('chartHeadline is negative when the most recent point drops', () => {
    const points: LinePoint[] = [
      { t: NOW - 2 * DAY, v: 100, workoutId: 'a' },
      { t: NOW - DAY, v: 90, workoutId: 'b' },
      { t: NOW, v: 85, workoutId: 'c' },
    ];
    const head = chartHeadline(points)!;
    expect(head.current.v).toBe(85);
    expect(head.delta).toBe(-15);
  });

  test('chartHeadline is null without points', () => {
    expect(chartHeadline([])).toBeNull();
  });
});