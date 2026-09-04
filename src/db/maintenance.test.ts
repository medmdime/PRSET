import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { bodyMeasurements, exercises, imports, personalRecords, workouts } from '@/db/schema';
import {
  __setSecureBackendForTests,
  loadTokens,
  saveTokens,
  type SecureBackend,
  type StravaTokens,
} from '@/integrations/strava/tokens';
import { deviceId } from '@/lib/device';
import { kv } from '@/lib/mmkv';
import { useSettings } from '@/store/settings';
import { eraseLocalData, type WipePlatform } from './maintenance';

function memoryBackend(): SecureBackend {
  const store = new Map<string, string>();
  return {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    deleteItem: async (key) => {
      store.delete(key);
    },
  };
}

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

    // Strava tokens + Google link are wiped too (G-051). The native tail is
    // faked: expo-file-system / expo-secure-store cannot load under bun, so
    // the media step only records its dirs while Strava/Google run for real
    // (memory secure backend; signOut is a local no-op without env ids).
    __setSecureBackendForTests(memoryBackend());
    const calls: string[] = [];
    const platform: WipePlatform = {
      deleteMediaDirs: async (subdirs) => {
        calls.push(`media:${subdirs.join(',')}`);
      },
      clearStravaKeys: async () => {
        calls.push('strava');
        const { clearTokens } = await import('@/integrations/strava/tokens');
        await clearTokens();
      },
      signOutGoogle: async () => {
        calls.push('google');
        const { signOut } = await import('@/sync/google');
        await signOut();
      },
    };
    try {
      const tokens: StravaTokens = {
        accessToken: 'a',
        refreshToken: 'r',
        expiresAt: 1_800_000_000,
        athleteId: 7,
        athleteName: 'Thomas R.',
      };
      await saveTokens(tokens);
      useSettings.getState().set({ googleAccountEmail: 'thomas@gmail.com', googleConnectedAt: t });

      await eraseLocalData(db, platform);

      expect(calls[0]).toContain('media:photos');
      expect(calls).toContain('strava');
      expect(calls).toContain('google');
      expect(await loadTokens()).toBeNull();
      expect(useSettings.getState().googleAccountEmail).toBeNull();
    } finally {
      __setSecureBackendForTests(null);
    }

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
