// Tests for the sync engine (ticket T-082): mocked drive + `createTestDb`
// cover first upload, remote-newer merge, a 412 re-pull retry, offline skip,
// and the single-flight mutex.

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as exercisesRepo from '@/db/repo/exercises';
import * as workoutsRepo from '@/db/repo/workouts';
import { workouts } from '@/db/schema';
import { DEFAULT_SETTINGS, useSettings } from '@/store/settings';

import { __cancelScheduledSync, __resetSyncDeps, __setSyncDeps, restoreFromDrive, scheduleSync, sync, syncErrorKey } from './engine';
import { DriveConflictError } from './drive';
import type { DriveFileRef } from './drive';
import { serializeBackup } from './format';

const TOKEN = 'test-token';

function seedWorkout(db: ReturnType<typeof createTestDb>, title: string, startedAt: number) {
  const ex = exercisesRepo.createCustomExercise(db, {
    name: `${title}-ex`,
    measureType: 'weight_reps',
    primaryMuscle: 'pectoraux',
    equipment: 'barre',
  });
  const w = workoutsRepo.startWorkout(db, { title, startedAt });
  const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.id);
  workoutsRepo.addSet(db, we.id, { weightKg: 80, reps: 8, completed: true } as never);
  workoutsRepo.finishWorkout(db, w.id, { endedAt: startedAt + 1000 });
  return w;
}

function resetSettings() {
  useSettings.getState().set({
    googleAccountEmail: null,
    googleConnectedAt: null,
    lastSyncAt: null,
    lastSyncError: null,
    driveBackupFileId: null,
    driveBackupEtag: null,
    syncEnabled: true,
    onboardingDone: true,
  });
}

beforeEach(() => {
  __resetSyncDeps();
  __cancelScheduledSync();
  resetSettings();
});

afterEach(() => {
  __resetSyncDeps();
  __cancelScheduledSync();
  resetSettings();
});

function baseDeps(db: ReturnType<typeof createTestDb>, opts?: { online?: boolean }) {
  __setSyncDeps({
    getDb: () => Promise.resolve(db),
    getAccessToken: () => Promise.resolve(TOKEN),
    isOnline: () => Promise.resolve(opts?.online ?? true),
    now: () => 1_000_000,
  });
}

describe('sync', () => {
  test('first sync uploads the local snapshot and stores the sync state', async () => {
    const db = createTestDb();
    seedWorkout(db, 'Push A', 1000);
    baseDeps(db);
    let uploadedJson = '';
    __setSyncDeps({
      drive: {
        find: () => Promise.resolve(null),
        download: () => Promise.reject(new Error('should not download')),
        upload: (_token, json, ref) => {
          uploadedJson = json;
          expect(_token).toBe(TOKEN);
          expect(ref).toBeNull();
          return Promise.resolve({ id: 'file-1', modifiedTime: '2026-09-03T10:00:00.000Z', etag: '"v1"' });
        },
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com' });

    expect(await sync('manual')).toBe('ok');
    expect(uploadedJson).toContain('Push A');
    const s = useSettings.getState();
    expect(s.lastSyncAt).toBe(1_000_000);
    expect(s.driveBackupFileId).toBe('file-1');
    expect(s.driveBackupEtag).toBe('"v1"');
    expect(s.lastSyncError).toBeNull();
  });

  test('a remote backup with a newer workout is merged locally then pushed', async () => {
    const db = createTestDb();
    seedWorkout(db, 'Local', 1000);
    baseDeps(db);

    const remoteDb = createTestDb();
    seedWorkout(remoteDb, 'Remote', 5000);
    const remoteJson = JSON.stringify(
      serializeBackup(remoteDb, { appVersion: '0.1.0', deviceId: 'device-b', settings: DEFAULT_SETTINGS, now: 9999 }),
    );
    let pushed = '';
    __setSyncDeps({
      drive: {
        find: () => Promise.resolve({ id: 'file-9', modifiedTime: '2026-09-03T12:00:00.000Z', etag: '"v8"' }),
        download: () => Promise.resolve({ json: remoteJson, etag: '"v8"' }),
        upload: (_token, json, ref) => {
          pushed = json;
          expect((_token as string)).toBe(TOKEN);
          expect((ref as DriveFileRef | null)?.id).toBe('file-9');
          return Promise.resolve({ id: 'file-9', modifiedTime: '2026-09-03T12:01:00.000Z', etag: '"v9"' });
        },
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com', lastSyncAt: 100 });

    expect(await sync('foreground')).toBe('ok');
    const titles = db
      .select()
      .from(workouts)
      .all()
      .map((w) => w.title);
    expect(titles).toContain('Local');
    expect(titles).toContain('Remote');
    expect(pushed).toContain('Remote');
    expect(pushed).toContain('Local');
  });

  test('a 412 on upload triggers one re-pull and succeeds', async () => {
    const db = createTestDb();
    seedWorkout(db, 'Local', 1000);
    baseDeps(db);

    const remoteDb = createTestDb();
    seedWorkout(remoteDb, 'Remote', 5000);
    const remoteJson = JSON.stringify(
      serializeBackup(remoteDb, { appVersion: '0.1.0', deviceId: 'device-b', settings: DEFAULT_SETTINGS, now: 9999 }),
    );
    let uploads = 0;
    let downloads = 0;
    __setSyncDeps({
      drive: {
        find: () => Promise.resolve({ id: 'file-9', modifiedTime: '2026-09-01T10:00:00.000Z', etag: '"v1"' }),
        download: () => {
          downloads += 1;
          return Promise.resolve({ json: remoteJson, etag: '"v2"' });
        },
        upload: () => {
          uploads += 1;
          if (uploads === 1) return Promise.reject(new DriveConflictError('update'));
          return Promise.resolve({ id: 'file-9', modifiedTime: '2026-09-03T12:01:00.000Z', etag: '"v3"' });
        },
        remove: () => Promise.resolve(),
      },
    });
    // Remote is older than lastSyncAt so the first pass skips the pull; the
    // 412 forces the fresh pull + retry.
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com', lastSyncAt: Date.parse('2026-09-02T00:00:00.000Z') });

    expect(await sync('manual')).toBe('ok');
    expect(uploads).toBe(2);
    expect(downloads).toBe(1);
    const titles = db
      .select()
      .from(workouts)
      .all()
      .map((w) => w.title);
    expect(titles).toContain('Remote');
  });

  test('offline returns skipped-offline with no fetch call and no error stored', async () => {
    const db = createTestDb();
    baseDeps(db, { online: false });
    let calls = 0;
    __setSyncDeps({
      drive: {
        find: () => {
          calls += 1;
          return Promise.resolve(null);
        },
        download: () => Promise.reject(new Error('no fetch expected')),
        upload: () => Promise.reject(new Error('no fetch expected')),
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com' });

    expect(await sync('manual')).toBe('skipped-offline');
    expect(calls).toBe(0);
    expect(useSettings.getState().lastSyncError).toBeNull();
  });

  test('a running sync is not re-entered: concurrent callers share one execution', async () => {
    const db = createTestDb();
    baseDeps(db);
    let finds = 0;
    let release: (v: DriveFileRef | null) => void = () => {};
    const gate = new Promise<DriveFileRef | null>((resolve) => {
      release = resolve;
    });
    __setSyncDeps({
      drive: {
        find: () => {
          finds += 1;
          return gate;
        },
        download: () => Promise.reject(new Error('no download expected')),
        upload: (_t, _j, _r) => Promise.resolve({ id: 'file-1', modifiedTime: 'm', etag: '"v1"' }),
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com' });

    const p1 = sync('manual');
    const p2 = sync('manual');
    release(null);
    const [o1, o2] = await Promise.all([p1, p2]);
    expect(finds).toBe(1);
    expect(o1).toBe('ok');
    expect(o2).toBe(o1);
  });

  test('without a Google user the sync is skipped', async () => {
    const db = createTestDb();
    baseDeps(db);
    expect(await sync('manual')).toBe('skipped-not-connected');
  });
});

describe('restoreFromDrive', () => {
  test("returns 'nothing' when the account has no backup", async () => {
    const db = createTestDb();
    baseDeps(db);
    __setSyncDeps({
      drive: {
        find: () => Promise.resolve(null),
        download: () => Promise.reject(new Error('no download expected')),
        upload: () => Promise.reject(new Error('no upload expected')),
        remove: () => Promise.resolve(),
      },
    });
    expect(await restoreFromDrive()).toBe('nothing');
  });
});

describe('syncErrorKey', () => {
  test('maps every SyncErrorCode to its errors.* key (spec 08 §S1)', () => {
    expect(syncErrorKey('auth')).toBe('errors.driveAuth');
    expect(syncErrorKey('network')).toBe('errors.offline');
    expect(syncErrorKey('format')).toBe('errors.backupCorrupt');
    expect(syncErrorKey('quota')).toBe('errors.driveQuota');
    expect(syncErrorKey('conflict')).toBe('errors.unknown');
    expect(syncErrorKey('unknown')).toBe('errors.unknown');
  });

  test('a quota failure stores the quota code', async () => {
    const db = createTestDb();
    baseDeps(db);
    __setSyncDeps({
      drive: {
        find: () => Promise.reject(new Error('drive create failed (507)')),
        download: () => Promise.reject(new Error('no download expected')),
        upload: () => Promise.reject(new Error('no upload expected')),
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com' });

    expect(await sync('manual')).toBe('error');
    expect(useSettings.getState().lastSyncError).toBe('quota');
  });
});

describe('scheduleSync', () => {
  test('debounces: two quick schedules run a single sync', async () => {
    const db = createTestDb();
    baseDeps(db);
    let uploads = 0;
    __setSyncDeps({
      drive: {
        find: () => Promise.resolve(null),
        download: () => Promise.reject(new Error('no download expected')),
        upload: () => {
          uploads += 1;
          return Promise.resolve({ id: 'file-1', modifiedTime: 'm', etag: '"v1"' });
        },
        remove: () => Promise.resolve(),
      },
    });
    useSettings.getState().set({ googleAccountEmail: 'rider@example.com' });

    scheduleSync('workout-saved', 5);
    scheduleSync('workout-saved', 5);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(uploads).toBe(1);
  });
});
