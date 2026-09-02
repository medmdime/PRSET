import { describe, expect, test } from 'bun:test';

import { countSets, nextSupersetGroup } from './active-workout-helpers';
import type { WorkoutTree } from '@/db/repo/workouts';

function makeTree(groups: (number | null)[], setsPerEx: number[]): WorkoutTree {
  return {
    id: 'w1',
    title: 'Test',
    startedAt: 1000,
    exercises: groups.map((g, i) => ({
      id: `we${i}`,
      workoutId: 'w1',
      exerciseId: `ex${i}`,
      position: i,
      supersetGroup: g,
      note: null,
      restSeconds: null,
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
      deviceId: 'd1',
      sets: Array.from({ length: setsPerEx[i] ?? 0 }, (_, j) => ({
        id: `s${i}-${j}`,
        workoutExerciseId: `we${i}`,
        position: j,
        setType: 'N' as const,
        weightKg: 80,
        reps: 8,
        durationS: null,
        distanceM: null,
        rpe: null,
        completed: true,
        completedAt: 1000,
        prFlags: [],
        createdAt: 0,
        updatedAt: 0,
        deletedAt: null,
        deviceId: 'd1',
      })),
    })),
    photos: [],
  } as unknown as WorkoutTree;
}

describe('active-workout-helpers', () => {
  test('nextSupersetGroup', () => {
    expect(nextSupersetGroup(null)).toBe(1);
    expect(nextSupersetGroup(makeTree([], []))).toBe(1);
    expect(nextSupersetGroup(makeTree([1, 1, 2], [1, 1, 1]))).toBe(3);
  });
  test('countSets', () => {
    expect(countSets(null)).toBe(0);
    expect(countSets(makeTree([null, null], [2, 3]))).toBe(5);
  });
});
