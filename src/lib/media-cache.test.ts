// clearMediaCache never touches SQLite (ticket T-072 §"Vider le cache"):
// row counts are identical before and after, and both expo-image clears run.

import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { addMeasurement } from '@/db/repo/measurements';
import { insertCompletedWorkout } from '@/db/repo/workouts';
import { bodyMeasurements, workouts, workoutSets } from '@/db/schema';

import { clearMediaCache } from './media-cache';

function count(db: ReturnType<typeof createTestDb>): number {
  const w = db.select().from(workouts).all().length;
  const s = db.select().from(workoutSets).all().length;
  const m = db.select().from(bodyMeasurements).all().length;
  return w + s + m;
}

describe('clearMediaCache', () => {
  test('clears disk + memory and changes no SQLite row', async () => {
    const db = createTestDb();
    insertCompletedWorkout(db, {
      workout: { title: 'T', startedAt: 1, endedAt: 2 },
      exercises: [],
    });
    addMeasurement(db, { kind: 'weight', value: 80, measuredAt: 1 });
    const before = count(db);
    expect(before).toBeGreaterThan(0);

    let disk = 0;
    let memory = 0;
    await clearMediaCache({
      clearDiskCache: async () => {
        disk += 1;
      },
      clearMemoryCache: async () => {
        memory += 1;
      },
    });

    expect(disk).toBe(1);
    expect(memory).toBe(1);
    expect(count(db)).toBe(before);
  });
});
