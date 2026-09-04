import { expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';

import { applySeed, buildSeedPlan, wipeSeed } from './seed';

test('applySeed inserts the plan through the repositories and wipeSeed removes it', () => {
  const db = createTestDb();
  const plan = buildSeedPlan(Date.now());
  const counts = applySeed(db, plan);
  expect(counts.workouts).toBe(plan.workouts.length);
  expect(counts.routines).toBeGreaterThan(0);
  const wiped = wipeSeed(db);
  expect(wiped.workouts).toBe(plan.workouts.length);
});
