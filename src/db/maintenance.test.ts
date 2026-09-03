import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { bodyMeasurements, exercises, imports, personalRecords, workouts } from '@/db/schema';
import { deviceId } from '@/lib/device';
import { kv } from '@/lib/mmkv';
import { useSettings } from '@/store/settings';
import { eraseLocalData } from './maintenance';

describe('eraseLocalData', () => {
  test('empties every table, resets settings, keeps device.id', async () => {
    const db = createTestDb();
    const t = Date.now();
    const stamp = { createdAt: t, updatedAt: t, deletedAt: null as null, deviceId: 'd1' };
    const wid = 'w1';
    db.insert(workouts).values({ id: wid, title: 'Push', startedAt: t, ...stamp }).run();
    db.insert(exercises).values({ id: 'e1', name: 'Bench', measureType: 'weight_reps', primaryMuscle: 'pectoraux', equipment: 'barre', ...stamp }).run();
    db.insert(bodyMeasurements).values({ id: 'm1', kind: 'weight', value: 80, measuredAt: t, ...stamp }).run();
    db.insert(personalRecords).values({ id: 'p1', exerciseId: 'e1', kind: 'max_weight', value: 100, workoutId: wid, achievedAt: t, createdAt: t, updatedAt: t }).run();
    db.insert(imports).values({ id: 'i1', source: 'hevy', importedAt: t, ...stamp }).run();

    const keep = deviceId();
    kv().set('some.junk', 'x');
    useSettings.getState().set({ username: 'thomas', onboardingDone: true });

    await eraseLocalData(db);

    expect(db.select().from(workouts).all()).toEqual([]);
    expect(db.select().from(exercises).all()).toEqual([]);
    expect(db.select().from(bodyMeasurements).all()).toEqual([]);
    expect(db.select().from(personalRecords).all()).toEqual([]);
    expect(db.select().from(imports).all()).toEqual([]);

    expect(deviceId()).toBe(keep);
    expect(kv().getString('some.junk')).toBeUndefined();
    expect(useSettings.getState().username).toBe('');
    expect(useSettings.getState().onboardingDone).toBe(false);
  });
});
