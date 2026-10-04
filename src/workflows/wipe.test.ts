// Journey 11 — "erase all my data": after it the phone is a fresh install.
// Nothing is left on disk or in memory, a session in progress is gone, and
// the app is back at onboarding. Only the anonymous device id is kept.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { releaseClock, resetWorld, world } from './harness';

const { eraseLocalData } = await import('@/db/maintenance');
const { SYNCED_TABLE_NAMES, isEmptyBackup, serializeBackup } = await import('@/sync/format');
const { addMeasurement } = await import('@/db/repo/measurements');
const { createRoutine } = await import('@/db/repo/routines');
const { createCustomExercise } = await import('@/db/repo/exercises');
const { listRecords } = await import('@/db/repo/records');
const { getActiveWorkout, listWorkouts } = await import('@/db/repo/workouts');
const { deviceId } = await import('@/lib/device');
const { kv } = await import('@/lib/mmkv');

const BENCH = 'developpe-couche-barre';

/** The device parts of the wipe (files, Strava keychain, Google link), recorded instead of run. */
function fakeDevice() {
  const calls: string[] = [];
  return {
    calls,
    platform: {
      deleteMediaDirs: async (dirs: readonly string[]) => void calls.push(`media:${dirs.length}`),
      clearStravaKeys: async () => void calls.push('strava'),
      signOutGoogle: async () => void calls.push('google'),
    },
  };
}

/** A phone that has been used: history, a routine, a custom exercise, a weigh-in, settings, a live session with a timer. */
async function useTheApp() {
  world.setSettings({ onboardingDone: true, displayName: 'Thomas', weightUnit: 'lb', weeklyGoal: 5 });
  await world.act().startEmpty();
  await world.act().addExercises([BENCH]);
  await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 80, reps: 8 });
  await world.act().finish();
  createRoutine(world.db, { title: 'Push' });
  createCustomExercise(world.db, { name: 'Curl maison', measureType: 'weight_reps', primaryMuscle: 'biceps', equipment: 'halteres' });
  addMeasurement(world.db, { kind: 'weight', value: 80 });

  await world.act().startEmpty();
  await world.act().addExercises([BENCH]);
  const block = world.workout()!.exercises[0]!;
  await world.act().toggleSet(block.sets[0]!.id, { weightKg: 82.5, reps: 8 });
  await world.timer().onSetCompleted(block.id, 1);
}

beforeEach(resetWorld);
afterAll(releaseClock);

describe('erase all data', () => {
  test('the database is empty: no row in any table, records included', async () => {
    await useTheApp();
    expect(listWorkouts(world.db).length).toBeGreaterThan(0);
    expect(listRecords(world.db, { exerciseId: BENCH }).length).toBeGreaterThan(0);

    await eraseLocalData(world.db, fakeDevice().platform);

    const backup = serializeBackup(world.db, { appVersion: '1.0.0', deviceId: 'x', settings: world.settings() });
    for (const name of SYNCED_TABLE_NAMES) expect([name, backup.tables[name].length]).toEqual([name, 0]);
    expect(isEmptyBackup(backup)).toBe(true);
    expect(world.db.select().from(world.schema.personalRecords).all()).toHaveLength(0);
  });

  test('the session in progress and its rest timer are gone from memory too', async () => {
    await useTheApp();
    expect(world.workout()).not.toBeNull();
    expect(world.timer().active).not.toBeNull();

    await eraseLocalData(world.db, fakeDevice().platform);
    await Promise.resolve();

    expect(world.workout()).toBeNull();
    expect(world.timer().active).toBeNull();
    expect(getActiveWorkout(world.db)).toBeNull();
    // Nothing comes back on the next launch.
    await world.act().hydrate();
    world.timer().hydrate();
    expect(world.workout()).toBeNull();
    expect(world.timer().active).toBeNull();
  });

  test('settings are back to their defaults, so the app opens on onboarding', async () => {
    await useTheApp();
    await eraseLocalData(world.db, fakeDevice().platform);

    const settings = world.settings();
    expect(settings.onboardingDone).toBe(false);
    expect(settings.displayName).toBe('');
    expect(settings.weightUnit).toBe('kg');
    expect(settings.weeklyGoal).toBe(3);
  });

  test('the key-value store keeps the device id and nothing about the user', async () => {
    const id = deviceId();
    await useTheApp();
    kv().set('some.leftover', 'x');

    await eraseLocalData(world.db, fakeDevice().platform);

    expect(deviceId()).toBe(id);
    expect(kv().getString('some.leftover')).toBeUndefined();
    expect(kv().getString('timer.active')).toBeUndefined();
  });

  test('files, the Strava keychain entry and the Google link are cleared as well', async () => {
    await useTheApp();
    const device = fakeDevice();
    await eraseLocalData(world.db, device.platform);
    expect(device.calls).toHaveLength(3);
    expect(device.calls).toContain('google');
    expect(device.calls).toContain('strava');
    expect(device.calls.some((call) => call.startsWith('media:') && call !== 'media:0')).toBe(true);
  });

  test('a failing device step never stops the wipe', async () => {
    await useTheApp();
    await eraseLocalData(world.db, {
      deleteMediaDirs: async () => {
        throw new Error('disk busy');
      },
      clearStravaKeys: async () => {
        throw new Error('keychain locked');
      },
      signOutGoogle: async () => {
        throw new Error('offline');
      },
    });
    expect(listWorkouts(world.db)).toHaveLength(0);
    expect(world.settings().onboardingDone).toBe(false);
  });

  test('the app is usable right after: a new workout can be logged', async () => {
    await useTheApp();
    await eraseLocalData(world.db, fakeDevice().platform);
    await Promise.resolve();

    await world.act().startEmpty();
    await world.act().addExercises([BENCH]);
    await world.act().toggleSet(world.workout()!.exercises[0]!.sets[0]!.id, { weightKg: 40, reps: 10 });
    await world.act().finish();

    expect(listWorkouts(world.db)).toHaveLength(1);
    expect(listRecords(world.db, { exerciseId: BENCH }).find((r) => r.kind === 'max_weight')!.value).toBe(40);
  });
});
