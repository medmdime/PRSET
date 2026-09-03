// Health sync triggers with a fake adapter on `createTestDb` (ticket T-113):
// workout write on save (duration + kcal), weigh-in write when source is
// PRSET, foreground import when source is Santé, and never any write-back.

import { describe, expect, mock, test } from 'bun:test';

import type { AppDb } from '@/db/types';
import type { HealthSyncDeps } from './sync';
import type { HealthAdapter, HealthWeightPoint, HealthWorkoutInput } from './types';

mock.module('react-native', () => ({ Platform: { OS: 'ios' } }));

const { createTestDb } = await import('@/db/test-db');
const { addMeasurement } = await import('@/db/repo/measurements');
const { finishWorkout, startWorkout } = await import('@/db/repo/workouts');
const { estimateKcal } = await import('@/domain/calc');
const { __setHealthAdapterForTests } = await import('./index');
const { onWeightAdded, onWorkoutSaved, pullWeightIfNeeded } = await import('./sync');
const { noopAdapter } = await import('./noop');

interface Fake {
  adapter: HealthAdapter;
  workouts: HealthWorkoutInput[];
  weights: { kg: number; at: number }[];
  synced: { healthLastWeightSyncAt: number }[];
  setLatest(p: HealthWeightPoint | null): void;
}

function fake(): Fake {
  const f: Fake = {
    adapter: {
      isAvailable: async () => true,
      requestPermissions: async () => 'granted',
      writeWorkout: async (w) => {
        f.workouts.push(w);
        return 'ext-1';
      },
      readLatestWeight: async () => latest,
      writeWeight: async (kg, at) => {
        f.weights.push({ kg, at });
      },
    },
    workouts: [],
    weights: [],
    synced: [],
    setLatest: (p) => {
      latest = p;
    },
  };
  let latest: HealthWeightPoint | null = null;
  return f;
}

const CONNECTED_PRSET: HealthSyncDeps['settings'] = {
  healthConnected: true,
  healthWriteWorkouts: true,
  healthWeightSource: 'prset',
};

function deps(f: Fake, settings: HealthSyncDeps['settings']): HealthSyncDeps {
  return { adapter: f.adapter, settings, onSynced: (patch) => f.synced.push(patch), now: () => 9999 };
}

/** Completed 1 h workout, returned with its startedAt. */
function seedWorkout(db: AppDb, startedAt: number): string {
  const w = startWorkout(db, { title: 'Push', startedAt });
  finishWorkout(db, w.id, { endedAt: startedAt + 3600_000 });
  return w.id;
}

describe('onWorkoutSaved', () => {
  test('writes a strength session with duration and kcal', async () => {
    const db = createTestDb();
    const f = fake();
    addMeasurement(db, { kind: 'weight', value: 80, measuredAt: 1000 });
    const startedAt = 10_000_000;
    const id = seedWorkout(db, startedAt);
    const ext = await onWorkoutSaved(db, id, deps(f, CONNECTED_PRSET));
    expect(ext).toBe('ext-1');
    expect(f.workouts).toHaveLength(1);
    expect(f.workouts[0]!.startedAt).toBe(startedAt);
    expect(f.workouts[0]!.endedAt).toBe(startedAt + 3600_000);
    expect(f.workouts[0]!.title).toBe('Push');
    expect(f.workouts[0]!.kcal).toBe(estimateKcal(80, 3600));
  });

  test('falls back to 75 kg without a weigh-in and skips when disabled', async () => {
    const db = createTestDb();
    const f = fake();
    const id = seedWorkout(db, 10_000_000);
    await onWorkoutSaved(db, id, deps(f, CONNECTED_PRSET));
    expect(f.workouts[0]!.kcal).toBe(estimateKcal(75, 3600));

    const f2 = fake();
    const id2 = seedWorkout(db, 20_000_000);
    const ext = await onWorkoutSaved(db, id2, deps(f2, { ...CONNECTED_PRSET, healthWriteWorkouts: false }));
    expect(ext).toBeNull();
    expect(f2.workouts).toHaveLength(0);

    const f3 = fake();
    const ext3 = await onWorkoutSaved(db, id2, deps(f3, { ...CONNECTED_PRSET, healthConnected: false }));
    expect(ext3).toBeNull();
    expect(f3.workouts).toHaveLength(0);
  });
});

describe('onWeightAdded', () => {
  test('mirrors the weigh-in when source is PRSET, never when source is Santé', async () => {
    const f = fake();
    await onWeightAdded(80.5, 5000, deps(f, CONNECTED_PRSET));
    expect(f.weights).toEqual([{ kg: 80.5, at: 5000 }]);
    expect(f.synced).toEqual([{ healthLastWeightSyncAt: 9999 }]);

    const f2 = fake();
    await onWeightAdded(80.5, 5000, deps(f2, { ...CONNECTED_PRSET, healthWeightSource: 'health' }));
    expect(f2.weights).toHaveLength(0);
    expect(f2.synced).toHaveLength(0);
  });
});

describe('pullWeightIfNeeded', () => {
  test('imports a strictly newer Health weight, ignores the no-loop cases', async () => {
    const db = createTestDb();
    addMeasurement(db, { kind: 'weight', value: 80, measuredAt: 2000 });
    const f = fake();
    const settings = { healthConnected: true, healthWriteWorkouts: true, healthWeightSource: 'health' as const };

    f.setLatest({ kg: 79.5, at: 3000 });
    expect(await pullWeightIfNeeded(db, deps(f, settings))).toBe(true);
    expect(f.synced).toHaveLength(1);

    // Same timestamp as the just-imported row (our own write-back): no loop.
    const f2 = fake();
    f2.setLatest({ kg: 79.5, at: 3000 });
    expect(await pullWeightIfNeeded(db, deps(f2, settings))).toBe(false);

    // Older remote weight: ignored.
    const f3 = fake();
    f3.setLatest({ kg: 81, at: 1000 });
    expect(await pullWeightIfNeeded(db, deps(f3, settings))).toBe(false);
  });

  test('does nothing when source is PRSET or disconnected', async () => {
    const db = createTestDb();
    const f = fake();
    f.setLatest({ kg: 79, at: 5000 });
    expect(await pullWeightIfNeeded(db, deps(f, CONNECTED_PRSET))).toBe(false);
    expect(await pullWeightIfNeeded(db, deps(f, { ...CONNECTED_PRSET, healthConnected: false, healthWeightSource: 'health' }))).toBe(false);
  });
});

describe('platform selection', () => {
  test('mocked iOS resolves off the noop adapter without native code', async () => {
    __setHealthAdapterForTests(noopAdapter);
    const { getHealth } = await import('./index');
    expect(await getHealth().isAvailable()).toBe(false);
    __setHealthAdapterForTests(null);
  });
});
