// Strava publish queue (ticket T-101): guards, enqueue, processor with a
// mocked `stravaFetch` transport on `createTestDb`. Covers the acceptance
// criteria: posted once, network error reschedules, success stores the id,
// a second run posts nothing, 429 keeps attempts, shouldPublish guards.

import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';

import { createTestDb } from '@/db/test-db';
import type { AppDb } from '@/db/types';
import { createCustomExercise } from '@/db/repo/exercises';
import {
  listStravaDue,
  listStravaFailed,
  markStravaAttempt,
  markStravaPending,
  markStravaSent,
} from '@/db/repo/workouts';
import { workouts, workoutExercises, workoutSets } from '@/db/schema';
import { deviceId } from '@/lib/device';
import { newId, now } from '@/lib/ids';
import { __setSecureBackendForTests, saveTokens, type SecureBackend } from './tokens';
import {
  enqueueWorkout,
  processQueue,
  shouldPublish,
  updateActivity,
  type PublishSettings,
} from './queue';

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

const ME = deviceId();
const SETTINGS: PublishSettings = { stravaConnected: true, stravaAutoPublish: true };

function deps(fetchFn?: typeof fetch) {
  return {
    now: Date.now,
    thisDevice: () => ME,
    getPublishSettings: () => SETTINGS,
    fetchFn,
    unit: 'kg' as const,
    locale: 'fr' as const,
  };
}

/** Completed workout with one exercise and two working sets. */
function seedWorkout(db: AppDb, opts: { visibility?: 'public' | 'private'; device?: string } = {}): string {
  const ex = createCustomExercise(db, {
    name: 'Développé couché',
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const wid = newId();
  const t = Date.now();
  db.insert(workouts)
    .values({
      id: wid,
      title: 'Push A',
      startedAt: t - 4320_000,
      endedAt: t,
      status: 'completed',
      visibility: opts.visibility ?? 'public',
      volumeKg: 660,
      setCount: 2,
      prCount: 0,
      stravaState: 'none',
      stravaAttempts: 0,
      stravaNextAttemptAt: null,
      stravaActivityId: null,
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
      deviceId: opts.device ?? ME,
    } as never)
    .run();
  const weId = newId();
  db.insert(workoutExercises)
    .values({
      id: weId,
      workoutId: wid,
      exerciseId: ex.id,
      position: 0,
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
      deviceId: opts.device ?? ME,
    } as never)
    .run();
  for (let i = 0; i < 2; i++) {
    db.insert(workoutSets)
      .values({
        id: newId(),
        workoutExerciseId: weId,
        position: i,
        setType: 'N',
        weightKg: 82.5,
        reps: 4,
        completed: true,
        completedAt: t,
        prFlags: [],
        createdAt: t,
        updatedAt: t,
        deletedAt: null,
        deviceId: opts.device ?? ME,
      } as never)
      .run();
  }
  return wid;
}

function row(db: AppDb, id: string) {
  return db.select().from(workouts).where(eq(workouts.id, id)).get() as typeof workouts.$inferSelect;
}

function jsonResponse(status: number, json: unknown) {
  return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(async () => {
  __setSecureBackendForTests(memoryBackend());
  await saveTokens({
    accessToken: 'valid-access',
    refreshToken: 'refresh-1',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    athleteId: 9,
    athleteName: 'Thomas R.',
  });
});

describe('shouldPublish', () => {
  const base = { visibility: 'public' as const, deviceId: ME, stravaActivityId: null, stravaState: 'none' as const };
  test('false for private / foreign device / already sent / not connected', () => {
    expect(shouldPublish({ ...base, visibility: 'private' }, SETTINGS, ME)).toBe(false);
    expect(shouldPublish({ ...base, deviceId: 'other-device' }, SETTINGS, ME)).toBe(false);
    expect(shouldPublish({ ...base, stravaActivityId: 1, stravaState: 'sent' }, SETTINGS, ME)).toBe(false);
    expect(shouldPublish({ ...base, stravaState: 'sent' }, SETTINGS, ME)).toBe(false);
    expect(shouldPublish(base, { stravaConnected: false, stravaAutoPublish: true }, ME)).toBe(false);
    expect(shouldPublish(base, { stravaConnected: true, stravaAutoPublish: false }, ME)).toBe(false);
  });
  test('per-workout override wins over the global setting', () => {
    expect(shouldPublish(base, { stravaConnected: true, stravaAutoPublish: false }, ME, true)).toBe(true);
    expect(shouldPublish(base, SETTINGS, ME, false)).toBe(false);
    expect(shouldPublish(base, SETTINGS, ME)).toBe(true);
  });
});

describe('repo strava transitions', () => {
  test('pending → attempt → sent, due and failed lists', () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    markStravaPending(db, id);
    let r = row(db, id);
    expect(r.stravaState).toBe('pending');
    expect(r.stravaAttempts).toBe(0);
    expect(listStravaDue(db, Date.now()).map((w) => w.id)).toContain(id);

    markStravaAttempt(db, id, { nextAttemptAt: Date.now() + 60_000, failed: false });
    r = row(db, id);
    expect(r.stravaState).toBe('pending');
    expect(r.stravaAttempts).toBe(1);
    expect(listStravaDue(db, Date.now())).toEqual([]);

    markStravaAttempt(db, id, { nextAttemptAt: null, failed: true });
    expect(listStravaFailed(db).map((w) => w.id)).toContain(id);

    markStravaSent(db, id, 4242);
    r = row(db, id);
    expect(r.stravaState).toBe('sent');
    expect(r.stravaActivityId).toBe(4242);
    expect(listStravaFailed(db)).toEqual([]);
  });
});

describe('processQueue', () => {
  test('due workouts are posted once; success stores the id; second run posts nothing', async () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    await enqueueWorkout(db, id, undefined, deps());
    expect(row(db, id).stravaState).toBe('pending');

    const calls: { url: string; init: RequestInit }[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      return jsonResponse(200, { id: 987 });
    }) as unknown as typeof fetch;
    await processQueue(db, deps(fetchFn));

    expect(calls.length).toBe(1);
    expect(calls[0]!.url).toContain('/api/v3/activities');
    const body = new URLSearchParams(calls[0]!.init.body as string);
    expect(body.get('sport_type')).toBe('WeightTraining');
    expect(body.get('name')).toBe('Push A');
    expect(body.get('distance')).toBe('0');
    expect(body.get('description')).toContain('via PRSET');
    const r = row(db, id);
    expect(r.stravaActivityId).toBe(987);
    expect(r.stravaState).toBe('sent');

    await processQueue(db, deps(fetchFn));
    expect(calls.length).toBe(1);
  });

  test('a network error schedules the next attempt with backoff', async () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    await enqueueWorkout(db, id, undefined, deps());
    const before = Date.now();
    const failing = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    await processQueue(db, deps(failing));
    const r = row(db, id);
    expect(r.stravaState).toBe('pending');
    expect(r.stravaAttempts).toBe(1);
    expect(r.stravaNextAttemptAt).not.toBeNull();
    expect(r.stravaNextAttemptAt!).toBeGreaterThanOrEqual(before + 60_000);
    expect(r.stravaNextAttemptAt!).toBeLessThanOrEqual(Date.now() + 60_000);
  });

  test('429 keeps attempts unchanged and pushes to the next day', async () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    await enqueueWorkout(db, id, undefined, deps());
    const before = Date.now();
    const limited = (async () => jsonResponse(429, {})) as unknown as typeof fetch;
    await processQueue(db, deps(limited));
    const r = row(db, id);
    expect(r.stravaState).toBe('pending');
    expect(r.stravaAttempts).toBe(0);
    expect(r.stravaNextAttemptAt!).toBeGreaterThanOrEqual(before + 86400_000);
  });

  test('five failures move the row to failed', async () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    await enqueueWorkout(db, id, undefined, deps());
    const failing = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    for (let i = 0; i < 6; i++) {
      // Make the row due again, like the backoff slot passing.
      db.update(workouts).set({ stravaNextAttemptAt: 0 } as never).where(eq(workouts.id, id)).run();
      await processQueue(db, deps(failing));
    }
    const r = row(db, id);
    expect(r.stravaState).toBe('failed');
    expect(r.stravaAttempts).toBe(6);
    expect(listStravaDue(db, now())).toEqual([]);
  });

  test('private and foreign-device workouts are never enqueued', async () => {
    const db = createTestDb();
    const priv = seedWorkout(db, { visibility: 'private' });
    const foreign = seedWorkout(db, { device: 'another-phone' });
    await enqueueWorkout(db, priv, undefined, deps());
    await enqueueWorkout(db, foreign, undefined, deps());
    expect(row(db, priv).stravaState).toBe('none');
    expect(row(db, foreign).stravaState).toBe('none');
  });

  test('updateActivity PUTs name and description for sent rows only', async () => {
    const db = createTestDb();
    const id = seedWorkout(db);
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      return jsonResponse(200, { id: 111 });
    }) as unknown as typeof fetch;
    // Not sent yet: no-op.
    await updateActivity(db, id, deps(fetchFn));
    expect(calls.length).toBe(0);

    markStravaSent(db, id, 555);
    await updateActivity(db, id, deps(fetchFn));
    expect(calls.length).toBe(1);
    expect(calls[0]!.url).toContain('/api/v3/activities/555');
    expect((calls[0]!.init.method ?? '')).toBe('PUT');
    const body = new URLSearchParams(calls[0]!.init.body as string);
    expect(body.get('name')).toBe('Push A');
    expect(body.get('description')).toContain('via PRSET');
  });
});
