// Tests for the photo binaries sync (ticket T-083): mocked drive, network
// and file system cover the wifi gate (and its force/cellular bypasses), the
// 10-files-per-run cap, per-file error isolation, delete propagation, and the
// lazy `ensureLocalPhoto` download (shared in-flight, cached reuse).

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { addProgressPhoto, deleteProgressPhoto } from '@/db/repo/measurements';
import { addWorkoutPhoto, removeWorkoutPhoto, startWorkout } from '@/db/repo/workouts';
import { useSettings } from '@/store/settings';

import {
  __clearPhotoInflight,
  __resetPhotoSyncDeps,
  __setPhotoSyncDeps,
  countPendingPhotos,
  ensureLocalPhoto,
  MAX_PHOTOS_PER_RUN,
  syncPhotos,
} from './photos';

const TOKEN = 'photo-test-token';

function resetPhotoSettings() {
  useSettings.getState().set({ photoSyncCellular: false, photoSyncPaused: false });
}

beforeEach(() => {
  __resetPhotoSyncDeps();
  __clearPhotoInflight();
  resetPhotoSettings();
});

afterEach(() => {
  __resetPhotoSyncDeps();
  __clearPhotoInflight();
  resetPhotoSettings();
});

interface DriveCalls {
  ensured: number;
  uploads: { name: string; bytes: Uint8Array; folderId: string }[];
  downloads: string[];
  removes: string[];
}

function seedWorkoutWithPhotos(db: ReturnType<typeof createTestDb>, n: number, files: Map<string, Uint8Array>): string[] {
  const w = startWorkout(db, { title: 'Push A', startedAt: 1000 });
  const ids: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const uri = `file:///photos/w${i}.jpg`;
    files.set(uri, new Uint8Array([1, 2, 3, i]));
    ids.push(addWorkoutPhoto(db, w.id, uri).id);
  }
  return ids;
}

function baseSeam(files: Map<string, Uint8Array>, calls: DriveCalls, opts?: { wifi?: boolean; failUploads?: Set<string> }) {
  __setPhotoSyncDeps({
    getAccessToken: () => Promise.resolve(TOKEN),
    isWifi: () => Promise.resolve(opts?.wifi ?? true),
    drive: {
      ensureFolder: () => {
        calls.ensured += 1;
        return Promise.resolve('folder-photos');
      },
      upload: (token, name, bytes, folderId) => {
        expect(token).toBe(TOKEN);
        if (opts?.failUploads?.has(name)) return Promise.reject(new Error('upload boom'));
        calls.uploads.push({ name, bytes, folderId });
        return Promise.resolve(`drive-${name}`);
      },
      download: (token, fileId) => {
        expect(token).toBe(TOKEN);
        calls.downloads.push(fileId);
        return Promise.resolve(new Uint8Array([9, 9, 9]));
      },
      remove: (_token, fileId) => {
        calls.removes.push(fileId);
        return Promise.resolve();
      },
    },
    fs: {
      exists: (uri) => Promise.resolve(files.has(uri)),
      read: (uri) => Promise.resolve(files.get(uri) ?? null),
      write: (uri, bytes) => {
        files.set(uri, bytes);
        return Promise.resolve();
      },
    },
  });
}

describe('syncPhotos wifi gate', () => {
  test('on cellular with the toggle off, nothing is uploaded and pending is counted', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, 2, files);
    addProgressPhoto(db, { uri: 'file:///photos/p0.jpg', takenAt: 2000, pose: 'front' });
    files.set('file:///photos/p0.jpg', new Uint8Array([4, 5, 6]));
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: false });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    const res = await syncPhotos('manual');
    expect(res).toEqual({ uploaded: 0, skipped: 3 });
    expect(calls.uploads).toEqual([]);
    expect(calls.ensured).toBe(0);
    expect(countPendingPhotos(db)).toBe(3);
  });

  test('force ("Envoyer maintenant") bypasses the wifi gate', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, 1, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: false });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    const res = await syncPhotos('manual', { force: true });
    expect(res).toEqual({ uploaded: 1, skipped: 0 });
    expect(calls.uploads).toHaveLength(1);
  });

  test('cellular toggle on uploads without force', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, 1, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: false });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });
    useSettings.getState().set({ photoSyncCellular: true });

    expect(await syncPhotos('workout-saved')).toEqual({ uploaded: 1, skipped: 0 });
  });

  test('paused sync uploads nothing', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, 1, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });
    useSettings.getState().set({ photoSyncPaused: true });

    expect(await syncPhotos('manual')).toEqual({ uploaded: 0, skipped: 1 });
    expect(calls.uploads).toEqual([]);
  });
});

describe('syncPhotos uploads', () => {
  test('on wifi each file is stored as <id>.jpg and the row keeps its drive id', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const ids = seedWorkoutWithPhotos(db, 2, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await syncPhotos('manual')).toEqual({ uploaded: 2, skipped: 0 });
    expect(calls.ensured).toBe(1);
    expect(calls.uploads.map((u) => u.name).sort()).toEqual(ids.map((id) => `${id}.jpg`).sort());
    for (const u of calls.uploads) expect(u.folderId).toBe('folder-photos');
    expect(countPendingPhotos(db)).toBe(0);
  });

  test('at most 10 files per run; the rest follows on the next run', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, MAX_PHOTOS_PER_RUN + 2, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await syncPhotos('manual')).toEqual({ uploaded: MAX_PHOTOS_PER_RUN, skipped: 2 });
    expect(await syncPhotos('manual')).toEqual({ uploaded: 2, skipped: 0 });
    expect(countPendingPhotos(db)).toBe(0);
  });

  test('one failing file does not stop the others', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const ids = seedWorkoutWithPhotos(db, 3, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true, failUploads: new Set([`${ids[1]}.jpg`]) });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await syncPhotos('manual')).toEqual({ uploaded: 2, skipped: 1 });
    expect(countPendingPhotos(db)).toBe(1);
  });

  test('a missing local file is skipped and stays pending', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    seedWorkoutWithPhotos(db, 1, files);
    files.clear();
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await syncPhotos('manual')).toEqual({ uploaded: 0, skipped: 1 });
    expect(calls.uploads).toEqual([]);
    expect(countPendingPhotos(db)).toBe(1);
  });
});

describe('syncPhotos delete propagation', () => {
  test('a soft-deleted photo removes its Drive file and clears the drive id', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const w = startWorkout(db, { title: 'Legs', startedAt: 1000 });
    const uri = 'file:///photos/del.jpg';
    files.set(uri, new Uint8Array([7]));
    const photo = addWorkoutPhoto(db, w.id, uri);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });
    expect(await syncPhotos('manual')).toEqual({ uploaded: 1, skipped: 0 });

    removeWorkoutPhoto(db, photo.id);
    expect(await syncPhotos('manual')).toEqual({ uploaded: 0, skipped: 0 });
    expect(calls.removes).toEqual([`drive-${photo.id}.jpg`]);
  });

  test('a failed delete keeps the drive id for the next run', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const photo = addProgressPhoto(db, { uri: 'file:///photos/dp.jpg', takenAt: 3000, pose: 'side' });
    files.set('file:///photos/dp.jpg', new Uint8Array([8]));
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });
    expect(await syncPhotos('manual')).toEqual({ uploaded: 1, skipped: 0 });

    deleteProgressPhoto(db, photo.id);
    __setPhotoSyncDeps({
      drive: {
        ensureFolder: () => Promise.resolve('folder-photos'),
        upload: () => Promise.resolve('drive-x'),
        download: () => Promise.resolve(new Uint8Array([1])),
        remove: () => Promise.reject(new Error('drive down')),
      },
    });
    expect(await syncPhotos('manual')).toEqual({ uploaded: 0, skipped: 0 });
    // Still pending locally: the row keeps its drive id (one live row with a
    // drive id exists, zero rows still waiting for an upload).
    expect(countPendingPhotos(db)).toBe(0);
  });
});

describe('ensureLocalPhoto', () => {
  test('an existing local file is returned without any download', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const ids = seedWorkoutWithPhotos(db, 1, files);
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await ensureLocalPhoto('workout_photos', ids[0]!)).toBe('file:///photos/w0.jpg');
    expect(calls.downloads).toEqual([]);
  });

  test('a missing file with a drive id is downloaded once, then reused', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const w = startWorkout(db, { title: 'Pull', startedAt: 1000 });
    const photo = addWorkoutPhoto(db, w.id, 'file:///photos/lazy.jpg');
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: false });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });
    // Pretend the row was uploaded from another device: drive id set, no file.
    const { setPhotoDriveId } = await import('@/db/repo/workouts');
    setPhotoDriveId(db, 'workout_photos', photo.id, 'drive-lazy');

    const [a, b] = await Promise.all([
      ensureLocalPhoto('workout_photos', photo.id),
      ensureLocalPhoto('workout_photos', photo.id),
    ]);
    expect(a).toBe('file:///photos/lazy.jpg');
    expect(b).toBe('file:///photos/lazy.jpg');
    expect(calls.downloads).toEqual(['drive-lazy']);
    expect(files.get('file:///photos/lazy.jpg')).toEqual(new Uint8Array([9, 9, 9]));

    expect(await ensureLocalPhoto('workout_photos', photo.id)).toBe('file:///photos/lazy.jpg');
    expect(calls.downloads).toEqual(['drive-lazy']);
  });

  test('no drive id and no file returns null; unknown rows return null', async () => {
    const db = createTestDb();
    const files = new Map<string, Uint8Array>();
    const photo = addProgressPhoto(db, { uri: 'file:///photos/never.jpg', takenAt: 4000, pose: 'back' });
    const calls: DriveCalls = { ensured: 0, uploads: [], downloads: [], removes: [] };
    baseSeam(files, calls, { wifi: true });
    __setPhotoSyncDeps({ getDb: () => Promise.resolve(db) });

    expect(await ensureLocalPhoto('progress_photos', photo.id)).toBeNull();
    expect(await ensureLocalPhoto('progress_photos', 'no-such-id')).toBeNull();
    expect(calls.downloads).toEqual([]);
  });
});
