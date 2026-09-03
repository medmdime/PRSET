// Strava import (ticket T-102): sport mapping, tree building, paginated
// import with mocked fetch on `createTestDb`. Covers the acceptance criteria:
// mapping, completed private cardio tree with `stravaState: 'sent'`,
// pagination (2 pages), known-id skip, `stravaLastImportAt` update, second
// run importing nothing, and imported rows never qualifying for publish.

import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import type { AppDb } from '@/db/types';
import { insertCompletedWorkout, workoutByStravaActivityId } from '@/db/repo/workouts';
import { shouldPublish } from './queue';
import { __setSecureBackendForTests, saveTokens, type SecureBackend } from './tokens';
import {
  activityToWorkoutTree,
  importStravaActivities,
  mapSportType,
  type StravaActivity,
} from './import';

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

async function seedTokens(scope: string | null = 'activity:write,activity:read'): Promise<void> {
  __setSecureBackendForTests(memoryBackend());
  await saveTokens({
    accessToken: 'valid-access',
    refreshToken: 'refresh-1',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    athleteId: 9,
    athleteName: 'Thomas R.',
    ...(scope == null ? {} : { scope }),
  });
}

function activity(id: number, sportType: string, name = `Activity ${id}`): StravaActivity {
  return {
    id,
    name,
    sport_type: sportType,
    type: sportType,
    start_date_local: '2026-08-30T18:32:10Z',
    elapsed_time: 3600,
    moving_time: 3300,
    distance: 10000,
  };
}

describe('mapSportType', () => {
  test('covers Run/Ride/Rowing/Walk/Swim/unknown', () => {
    expect(mapSportType('Run')).toBe('course-exterieur');
    expect(mapSportType('TrailRun')).toBe('course-exterieur');
    expect(mapSportType('Ride')).toBe('velo');
    expect(mapSportType('VirtualRide')).toBe('velo');
    expect(mapSportType('Rowing')).toBe('rameur');
    expect(mapSportType('Walk')).toBe('marche');
    expect(mapSportType('Hike')).toBe('marche');
    expect(mapSportType('Swim')).toBe('natation');
    expect(mapSportType('WeightTraining')).toBeNull();
    expect(mapSportType('Yoga')).toBeNull();
  });
});

describe('activityToWorkoutTree', () => {
  test('builds a completed private cardio workout with stravaState sent', () => {
    const tree = activityToWorkoutTree(activity(101, 'Run', 'Morning Run'), 'device-1');
    expect(tree.workout.title).toBe('Morning Run');
    expect(tree.workout.visibility).toBe('private');
    expect(tree.workout.importSource).toBe('strava');
    expect(tree.workout.stravaActivityId).toBe(101);
    expect(tree.workout.stravaState).toBe('sent');
    expect(tree.workout.startedAt).toBe(Date.parse('2026-08-30T18:32:10Z'));
    expect(tree.workout.endedAt).toBe(tree.workout.startedAt + 3600_000);
    expect(tree.exercises).toHaveLength(1);
    expect(tree.exercises[0]!.exerciseId).toBe('course-exterieur');
    const set = tree.exercises[0]!.sets[0]!;
    expect(set.completed).toBe(true);
    expect(set.durationS).toBe(3300);
    expect(set.distanceM).toBe(10000);
  });
});

describe('importStravaActivities', () => {
  test('paginates (2 pages), skips known ids and unknown sports, updates stravaLastImportAt', async () => {
    const db: AppDb = createTestDb();
    await seedTokens();

    // One id is already known: it must be skipped, not duplicated.
    insertCompletedWorkout(
      db,
      activityToWorkoutTree(activity(2, 'Run', 'Seeded'), 'device-1') as never,
      { skipRecompute: true },
    );
    expect(workoutByStravaActivityId(db, 2)?.stravaActivityId).toBe(2);

    // Page 1: a full page of 50 runs. Page 2: one known id, one new ride,
    // one unmapped sport. Page 3 is never requested (short page stops).
    const page1 = Array.from({ length: 50 }, (_, i) => activity(i + 1, 'Run'));
    const page2 = [activity(2, 'Run', 'Seeded'), activity(51, 'Ride', 'Evening Ride'), activity(52, 'WeightTraining', 'Gym')];
    const seenUrls: string[] = [];
    const fetchFn = (async (url: string) => {
      seenUrls.push(String(url));
      const u = new URL(String(url));
      const page = Number(u.searchParams.get('page') ?? '1');
      const body = page === 1 ? page1 : page2;
      return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as unknown as typeof fetch;

    const seen: { lastImportAt: number | null } = { lastImportAt: null };
    const out = await importStravaActivities(db, {
      force: true,
      now: () => 1_700_000_000_000,
      fetchFn,
      getImportSettings: () => ({ stravaConnected: true, stravaImportEnabled: true, stravaLastImportAt: null }),
      setLastImportAt: (ms: number) => {
        seen.lastImportAt = ms;
      },
    });

    // 49 new runs (id 2 already known on page 1) + 1 ride = 50 imported;
    // id 2 twice (both pages) + WeightTraining = 3 skipped.
    expect(out).toEqual({ imported: 50, skipped: 3 });
    expect(seen.lastImportAt).toBe(1_700_000_000_000);
    expect(seenUrls).toHaveLength(2);
    expect(seenUrls[0]).toContain('/api/v3/athlete/activities');
    expect(seenUrls[0]).toContain('per_page=50');
    expect(seenUrls[1]).toContain('page=2');
    expect(workoutByStravaActivityId(db, 51)?.importSource).toBe('strava');
    expect(workoutByStravaActivityId(db, 51)?.stravaState).toBe('sent');
    expect(workoutByStravaActivityId(db, 51)?.visibility).toBe('private');
    expect(workoutByStravaActivityId(db, 52)).toBeNull();
  });

  test('running the import twice imports nothing the second time', async () => {
    const db: AppDb = createTestDb();
    await seedTokens();
    const fetchFn = (async () => {
      return new Response(JSON.stringify([activity(7, 'Swim', 'Lake Swim')]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;
    const settings = { stravaConnected: true, stravaImportEnabled: true, stravaLastImportAt: null as number | null };
    const deps = {
      fetchFn,
      getImportSettings: () => ({ ...settings }),
      setLastImportAt: (ms: number) => {
        settings.stravaLastImportAt = ms;
      },
    };
    const first = await importStravaActivities(db, { force: true, ...deps });
    expect(first.imported).toBe(1);
    const second = await importStravaActivities(db, { force: true, ...deps });
    expect(second).toEqual({ imported: 0, skipped: 1 });
  });

  test('imported rows never qualify for publish', async () => {
    const db: AppDb = createTestDb();
    await seedTokens();
    const fetchFn = (async () => {
      return new Response(JSON.stringify([activity(9, 'Run', 'Tempo')]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;
    await importStravaActivities(db, {
      force: true,
      fetchFn,
      getImportSettings: () => ({ stravaConnected: true, stravaImportEnabled: true, stravaLastImportAt: null }),
      setLastImportAt: () => {},
    });
    const row = workoutByStravaActivityId(db, 9);
    expect(row).not.toBeNull();
    expect(
      shouldPublish(
        {
          visibility: row!.visibility,
          deviceId: row!.deviceId,
          stravaActivityId: row!.stravaActivityId,
          stravaState: row!.stravaState,
        },
        { stravaConnected: true, stravaAutoPublish: true },
        row!.deviceId,
        true,
      ),
    ).toBe(false);
  });

  test('no-op without the toggle, without connection, or without the read scope', async () => {
    const db: AppDb = createTestDb();
    await seedTokens();
    let calls = 0;
    const fetchFn = (async () => {
      calls += 1;
      return new Response('[]', { status: 200 });
    }) as unknown as typeof fetch;
    const base = { fetchFn, setLastImportAt: () => {} };
    // Toggle off.
    expect(
      await importStravaActivities(db, {
        ...base,
        getImportSettings: () => ({ stravaConnected: true, stravaImportEnabled: false, stravaLastImportAt: null }),
      }),
    ).toEqual({ imported: 0, skipped: 0 });
    // Disconnected.
    expect(
      await importStravaActivities(db, {
        ...base,
        getImportSettings: () => ({ stravaConnected: false, stravaImportEnabled: true, stravaLastImportAt: null }),
      }),
    ).toEqual({ imported: 0, skipped: 0 });
    // Throttled (6 h): no fetch.
    expect(
      await importStravaActivities(db, {
        ...base,
        now: () => 1_700_000_000_000,
        getImportSettings: () => ({ stravaConnected: true, stravaImportEnabled: true, stravaLastImportAt: 1_700_000_000_000 - 3600_000 }),
      }),
    ).toEqual({ imported: 0, skipped: 0 });
    expect(calls).toBe(0);

    // Write-only grant: no fetch either.
    await seedTokens('activity:write');
    expect(
      await importStravaActivities(db, {
        force: true,
        ...base,
        getImportSettings: () => ({ stravaConnected: true, stravaImportEnabled: true, stravaLastImportAt: null }),
      }),
    ).toEqual({ imported: 0, skipped: 0 });
    expect(calls).toBe(0);
  });
});
