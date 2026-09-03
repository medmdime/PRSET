// Photo binaries sync (ticket T-083, docs/ARCHITECTURE.md §5): rows sync
// immediately inside `backup.json`, JPEG binaries follow lazily and
// wifi-first. Never throws to the UI: every failure is isolated per file and
// counted as `skipped`.
//
// Testability: every platform seam (db, token, wifi check, drive calls, file
// IO) goes through `PhotoSyncDeps`, overridden in tests with
// `__setPhotoSyncDeps`. The defaults lazy-import native modules so
// `bun test` never parses them.

import type { AppDb } from '@/db/types';
import {
  getProgressPhoto,
  listPhotosDeletedWithDriveId as listDeletedProgress,
  listPhotosMissingDriveId as listMissingProgress,
  setPhotoDriveId as setProgressDriveId,
} from '@/db/repo/measurements';
import {
  getWorkoutPhoto,
  listPhotosDeletedWithDriveId as listDeletedWorkout,
  listPhotosMissingDriveId as listMissingWorkout,
  setPhotoDriveId as setWorkoutDriveId,
} from '@/db/repo/workouts';
import { getSettings } from '@/store/settings';

import type { SyncReason } from './engine';
import { deleteBackup, downloadBinary, ensurePhotosFolder, uploadBinary } from './drive';

export type PhotoTable = 'workout_photos' | 'progress_photos';

export interface PhotoDriveDeps {
  ensureFolder: (token: string) => Promise<string>;
  upload: (token: string, name: string, bytes: Uint8Array, folderId: string) => Promise<string>;
  download: (token: string, fileId: string) => Promise<Uint8Array>;
  remove: (token: string, fileId: string) => Promise<void>;
}

export interface PhotoFsDeps {
  exists: (uri: string) => Promise<boolean>;
  read: (uri: string) => Promise<Uint8Array | null>;
  write: (uri: string, bytes: Uint8Array) => Promise<void>;
}

export interface PhotoSyncDeps {
  getDb: () => Promise<AppDb>;
  getAccessToken: () => Promise<string>;
  isWifi: () => Promise<boolean>;
  drive: PhotoDriveDeps;
  fs: PhotoFsDeps;
}

const defaultDeps: PhotoSyncDeps = {
  getDb: async () => (await import('@/db/client')).db,
  getAccessToken: async () => (await import('./google')).getAccessToken(),
  isWifi: async () => {
    const net = await import('expo-network');
    const state = await net.getNetworkStateAsync();
    return state.type === net.NetworkStateType.WIFI;
  },
  drive: {
    ensureFolder: (token) => ensurePhotosFolder(token),
    upload: async (token, name, bytes, folderId) => (await uploadBinary(token, name, bytes, folderId)).id,
    download: (token, fileId) => downloadBinary(token, fileId),
    remove: (token, fileId) => deleteBackup(token, fileId),
  },
  fs: {
    exists: async (uri) => {
      const { File } = await import('expo-file-system');
      return new File(uri).exists;
    },
    read: async (uri) => {
      try {
        const { File } = await import('expo-file-system');
        const f = new File(uri);
        if (!f.exists) return null;
        return await f.bytes();
      } catch {
        return null;
      }
    },
    write: async (uri, bytes) => {
      const { File } = await import('expo-file-system');
      const dest = new File(uri);
      const dir = dest.parentDirectory;
      if (!dir.exists) dir.create();
      dest.write(bytes);
    },
  },
};

let overrides: Partial<PhotoSyncDeps> = {};

/** Test seam: replace any platform dependency. Reset with `__resetPhotoSyncDeps`. */
export function __setPhotoSyncDeps(deps: Partial<PhotoSyncDeps>): void {
  overrides = { ...overrides, ...deps, drive: { ...defaultDeps.drive, ...overrides.drive, ...deps.drive }, fs: { ...defaultDeps.fs, ...overrides.fs, ...deps.fs } };
}

/** Test seam: back to the real defaults. */
export function __resetPhotoSyncDeps(): void {
  overrides = {};
}

/** Test seam: drop the in-flight lazy downloads. */
export function __clearPhotoInflight(): void {
  inflight.clear();
}

function photoDeps(): PhotoSyncDeps {
  return { ...defaultDeps, ...overrides, drive: { ...defaultDeps.drive, ...overrides.drive }, fs: { ...defaultDeps.fs, ...overrides.fs } };
}

/** At most this many JPEGs are uploaded per sync run (ticket T-083). */
export const MAX_PHOTOS_PER_RUN = 10;

interface PendingPhoto {
  table: PhotoTable;
  id: string;
  uri: string;
}

/** Live photos still waiting for their first upload, both tables. */
export function listPendingUploads(db: AppDb): PendingPhoto[] {
  const workout = listMissingWorkout(db).map((r) => ({ table: 'workout_photos' as const, id: r.id, uri: r.uri }));
  const progress = listMissingProgress(db).map((r) => ({ table: 'progress_photos' as const, id: r.id, uri: r.uri }));
  return [...workout, ...progress];
}

/** Pending-upload count for the Réglages "Photos en attente : N" line. */
export function countPendingPhotos(db: AppDb): number {
  return listPendingUploads(db).length;
}

function storeDriveId(db: AppDb, table: PhotoTable, id: string, driveFileId: string | null): void {
  if (table === 'workout_photos') setWorkoutDriveId(db, table, id, driveFileId);
  else setProgressDriveId(db, table, id, driveFileId);
}

async function propagateDeletes(d: PhotoSyncDeps, db: AppDb, token: string): Promise<void> {
  const deleted: { table: PhotoTable; id: string; driveFileId: string | null }[] = [
    ...listDeletedWorkout(db).map((r) => ({ table: 'workout_photos' as const, id: r.id, driveFileId: r.driveFileId })),
    ...listDeletedProgress(db).map((r) => ({ table: 'progress_photos' as const, id: r.id, driveFileId: r.driveFileId })),
  ];
  for (const row of deleted) {
    if (!row.driveFileId) continue;
    try {
      await d.drive.remove(token, row.driveFileId);
      storeDriveId(db, row.table, row.id, null);
    } catch {
      // Kept for the next run: one file never stops the others.
    }
  }
}

/**
 * Upload pending JPEGs to `prset/photos/<id>.jpg` (called by `engine.sync`
 * after the JSON push) and delete the Drive binaries of soft-deleted rows.
 * Wifi-first: on cellular with `photoSyncCellular` off (and no `force`),
 * nothing is uploaded. Paused (`photoSyncPaused`) skips everything. Never
 * throws: failures are counted as `skipped`.
 */
export async function syncPhotos(
  _reason: SyncReason,
  opts?: { force?: boolean },
): Promise<{ uploaded: number; skipped: number }> {
  try {
    return await runPhotoSync(opts);
  } catch {
    return { uploaded: 0, skipped: 0 };
  }
}

async function runPhotoSync(opts?: { force?: boolean }): Promise<{ uploaded: number; skipped: number }> {
  const d = photoDeps();
  const db = await d.getDb();
  const settings = getSettings();
  if (settings.photoSyncPaused) return { uploaded: 0, skipped: countPendingPhotos(db) };

  let token: string;
  try {
    token = await d.getAccessToken();
  } catch {
    return { uploaded: 0, skipped: countPendingPhotos(db) };
  }

  // Tiny metadata deletes run on any network; a failure keeps the row's
  // `driveFileId` so the next run retries.
  await propagateDeletes(d, db, token);

  const queue = listPendingUploads(db);
  let wifi = false;
  try {
    wifi = await d.isWifi();
  } catch {
    wifi = false;
  }
  const allowed = opts?.force === true || wifi || settings.photoSyncCellular;
  if (!allowed) return { uploaded: 0, skipped: queue.length };

  const batch = queue.slice(0, MAX_PHOTOS_PER_RUN);
  let uploaded = 0;
  let skipped = queue.length - batch.length;
  let folderId: string | null = null;
  for (const item of batch) {
    try {
      const bytes = await d.fs.read(item.uri);
      if (!bytes) {
        skipped += 1;
        continue;
      }
      if (!folderId) folderId = await d.drive.ensureFolder(token);
      const fileId = await d.drive.upload(token, `${item.id}.jpg`, bytes, folderId);
      storeDriveId(db, item.table, item.id, fileId);
      uploaded += 1;
    } catch {
      skipped += 1;
    }
  }
  return { uploaded, skipped };
}

// In-flight lazy downloads: concurrent `ensureLocalPhoto` calls for the same
// row share one promise (ticket T-083, `SyncedImage`).
const inflight = new Map<string, Promise<string | null>>();

/**
 * Return a local uri for a photo row, downloading the JPEG from Drive the
 * first time it is displayed when the local file is missing. Returns `null`
 * when there is nothing to show (unknown/deleted row, never uploaded, or
 * offline). Never throws.
 */
export function ensureLocalPhoto(table: PhotoTable, id: string): Promise<string | null> {
  const key = `${table}:${id}`;
  const running = inflight.get(key);
  if (running) return running;
  const task = loadPhoto(table, id).finally(() => {
    if (inflight.get(key) === task) inflight.delete(key);
  });
  inflight.set(key, task);
  return task;
}

async function loadPhoto(table: PhotoTable, id: string): Promise<string | null> {
  try {
    const d = photoDeps();
    const db = await d.getDb();
    const row = table === 'workout_photos' ? getWorkoutPhoto(db, id) : getProgressPhoto(db, id);
    if (!row || row.deletedAt != null) return null;
    try {
      if (await d.fs.exists(row.uri)) return row.uri;
    } catch {
      // Fall through to the Drive download.
    }
    if (!row.driveFileId) return null;
    const token = await d.getAccessToken();
    const bytes = await d.drive.download(token, row.driveFileId);
    await d.fs.write(row.uri, bytes);
    return row.uri;
  } catch {
    return null;
  }
}
