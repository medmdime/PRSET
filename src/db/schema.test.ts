import { describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';

import { exercises, workouts } from './schema';
import { createTestDb } from './test-db';

const stamp = { createdAt: 1, updatedAt: 1, deletedAt: null, deviceId: 'test-device' };

describe('schema & migrations', () => {
  test('migrations apply on an empty database and basic CRUD works', () => {
    const db = createTestDb();
    db.insert(exercises)
      .values({ id: 'x1', name: 'Perso', measureType: 'weight_reps', primaryMuscle: 'pectoraux', secondaryMuscles: ['triceps'], equipment: 'barre', ...stamp })
      .run();
    const row = db.select().from(exercises).where(eq(exercises.id, 'x1')).get();
    expect(row?.secondaryMuscles).toEqual(['triceps']);
    expect(row?.archivedAt).toBeNull();
  });

  test('only one active workout at a time (unique partial index)', () => {
    const db = createTestDb();
    db.insert(workouts).values({ id: 'w1', title: 'A', startedAt: 1, status: 'active', ...stamp }).run();
    expect(() => db.insert(workouts).values({ id: 'w2', title: 'B', startedAt: 2, status: 'active', ...stamp }).run()).toThrow();
    // a soft-deleted active workout no longer blocks
    db.update(workouts).set({ deletedAt: 3 }).where(eq(workouts.id, 'w1')).run();
    expect(() => db.insert(workouts).values({ id: 'w3', title: 'C', startedAt: 3, status: 'active', ...stamp }).run()).not.toThrow();
    // completed workouts are unlimited
    db.insert(workouts).values({ id: 'w4', title: 'D', startedAt: 4, endedAt: 5, status: 'completed', ...stamp }).run();
    db.insert(workouts).values({ id: 'w5', title: 'E', startedAt: 6, endedAt: 7, status: 'completed', ...stamp }).run();
    expect(db.select().from(workouts).all().length).toBe(4);
  });

  test('json defaults', () => {
    const db = createTestDb();
    db.insert(workouts).values({ id: 'w1', title: 'A', startedAt: 1, ...stamp }).run();
    const w = db.select().from(workouts).get();
    expect(w?.stravaState).toBe('none');
    expect(w?.visibility).toBe('private');
    expect(w?.volumeKg).toBe(0);
  });
});
