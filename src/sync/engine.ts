// Sync engine (docs/ARCHITECTURE.md §5, ticket T-082): pull → merge →
// recompute → push against the Drive backup file. Never throws to the UI:
// failures land in `settings.lastSyncError` and the outcome is returned.
// Offline is silent (`skipped-offline`, error field untouched).
//
// Testability: every platform seam (db, token, network, drive calls, clock)
// goes through `SyncDeps`, overridden in tests with `__setSyncDeps`. The
// defaults lazy-import native modules so `bun test` never parses them.

import type { AppDb } from '@/db/types';
import { deviceId } from '@/lib/device';
import { log } from '@/lib/log';
import { getSettings, settingsSnapshot, useSettings } from '@/store/settings';

import { applyMerge } from './apply';
import { BackupFormatError, parseBackup, serializeBackup } from './format';
import { mergeTables } from './merge';
import { syncPhotos } from './photos';
import {
  deleteBackup,
  downloadBackup,
  DriveAuthError,
  DriveConflictError,
  DriveError,
  findBackupFile,
  uploadBackup,
  type DriveFileRef,
} from './drive';

export type SyncReason = 'foreground' | 'workout-saved' | 'manual' | 'restore';
export type SyncOutcome = 'skipped-offline' | 'skipped-not-connected' | 'ok' | 'error';
export type SyncErrorCode = 'auth' | 'network' | 'conflict' | 'format' | 'quota' | 'unknown';

interface DriveDeps {
  find: (token: string) => Promise<DriveFileRef | null>;
  download: (token: string, fileId: string) => Promise<{ json: string; etag: string | null }>;
  upload: (token: string, json: string, ref: DriveFileRef | null) => Promise<DriveFileRef>;
  remove: (token: string, fileId: string) => Promise<void>;
}

export interface SyncDeps {
  getDb: () => Promise<AppDb>;
  getAccessToken: () => Promise<string>;
  isOnline: () => Promise<boolean>;
  drive: DriveDeps;
  appVersion: string;
  deviceId: () => string;
  now: () => number;
}

const FALLBACK_APP_VERSION = '0.1.0';

const defaultDeps: SyncDeps = {
  getDb: async () => (await import('@/db/client')).db,
  getAccessToken: async () => (await import('./google')).getAccessToken(),
  isOnline: async () => {
    const net = await import('expo-network');
    const state = await net.getNetworkStateAsync();
    return (state.isConnected ?? state.isInternetReachable) ?? true;
  },
  drive: {
    find: (token) => findBackupFile(token),
    download: (token, fileId) => downloadBackup(token, fileId),
    upload: (token, json, ref) => uploadBackup(token, json, ref),
    remove: (token, fileId) => deleteBackup(token, fileId),
  },
  appVersion: FALLBACK_APP_VERSION,
  deviceId: () => deviceId(),
  now: () => Date.now(),
};

let overrides: Partial<SyncDeps> = {};

/** Test seam: replace any platform dependency. Reset with `__resetSyncDeps`. */
export function __setSyncDeps(deps: Partial<SyncDeps>): void {
  overrides = { ...overrides, ...deps, drive: { ...defaultDeps.drive, ...overrides.drive, ...deps.drive } };
}

/** Test seam: back to the real defaults. */
export function __resetSyncDeps(): void {
  overrides = {};
}

function deps(): SyncDeps {
  return { ...defaultDeps, ...overrides, drive: { ...defaultDeps.drive, ...overrides.drive } };
}

function toErrorCode(error: unknown): SyncErrorCode {
  if (error instanceof DriveAuthError) return 'auth';
  if (error instanceof DriveConflictError) return 'conflict';
  if (error instanceof BackupFormatError) return 'format';
  const message = error instanceof Error ? error.message : String(error);
  // Drive reports a full disk as 403 storageQuotaExceeded / 412 is a
  // conflict, 507 insufficient storage (spec 08 §S1 `errors.driveQuota`).
  if (/quota|storage.*exceed|insufficient storage|\(507\)| 507/i.test(message)) return 'quota';
  if (error instanceof DriveError) return 'unknown';
  if (/network|fetch|not connected|offline|ENOTFOUND|EAI_AGAIN|timed out/i.test(message)) return 'network';
  return 'unknown';
}

/**
 * Reason label for the backup error row (spec 08 §S1): every `SyncErrorCode`
 * maps to an `errors.*` key. Version conflicts have no dedicated copy and
 * fall back to `errors.unknown` (the row already offers a retry).
 */
export function syncErrorKey(code: SyncErrorCode): string {
  switch (code) {
    case 'auth':
      return 'errors.driveAuth';
    case 'network':
      return 'errors.offline';
    case 'format':
      return 'errors.backupCorrupt';
    case 'quota':
      return 'errors.driveQuota';
    case 'conflict':
    case 'unknown':
      return 'errors.unknown';
  }
}

function refOf(found: DriveFileRef | null, etag: string | null): DriveFileRef | null {
  if (!found) return null;
  const next: DriveFileRef = { id: found.id, modifiedTime: found.modifiedTime };
  const version = etag ?? found.etag;
  if (version) next.etag = version;
  return next;
}

// Single-flight mutex: a running sync is not re-entered; concurrent callers
// share the in-flight promise (one fetch sequence, one result).
let current: Promise<SyncOutcome> | null = null;

export function sync(reason: SyncReason): Promise<SyncOutcome> {
  if (current) return current;
  current = runSync(reason).finally(() => {
    current = null;
  });
  return current;
}

async function runSync(reason: SyncReason): Promise<SyncOutcome> {
  const d = deps();
  const settings = getSettings();
  // The auto toggle gates background triggers only; a manual backup or an
  // explicit restore always runs (screen spec 08 §S1).
  if ((reason === 'foreground' || reason === 'workout-saved') && !settings.syncEnabled) {
    return 'skipped-not-connected';
  }
  if (!settings.googleAccountEmail) return 'skipped-not-connected';
  let online = true;
  try {
    online = await d.isOnline();
  } catch {
    online = true;
  }
  if (!online) return 'skipped-offline';

  let token: string;
  try {
    token = await d.getAccessToken();
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (message === 'not_signed_in' || message === 'cancelled') return 'skipped-not-connected';
    useSettings.getState().set({ lastSyncError: /network/i.test(message) ? 'network' : 'auth' });
    log('token failed', message);
    return 'error';
  }

  try {
    const db = await d.getDb();
    const now = d.now();
    const meta = { appVersion: d.appVersion, deviceId: d.deviceId(), settings: settingsSnapshot(), now };
    const found = await d.drive.find(token);
    const lastSyncAt = getSettings().lastSyncAt;
    const storedEtag = getSettings().driveBackupEtag;

    let remoteJson: string | null = null;
    let etag: string | null = storedEtag;
    if (found) {
      const remoteNewer = Number(Date.parse(found.modifiedTime)) > (lastSyncAt ?? 0);
      if (remoteNewer || reason === 'restore') {
        const downloaded = await d.drive.download(token, found.id);
        remoteJson = downloaded.json;
        etag = downloaded.etag ?? found.etag ?? storedEtag;
      }
    }

    let mergedJson: string;
    if (remoteJson === null) {
      mergedJson = JSON.stringify(serializeBackup(db, meta));
    } else {
      const remote = parseBackup(remoteJson);
      const local = serializeBackup(db, meta);
      const merged = mergeTables(local, remote, { localOnboarded: getSettings().onboardingDone });
      applyMerge(db, merged);
      useSettings.getState().set(merged.settings);
      mergedJson = JSON.stringify(serializeBackup(db, { ...meta, settings: settingsSnapshot(), now: d.now() }));
    }

    let uploaded: DriveFileRef;
    try {
      uploaded = await d.drive.upload(token, mergedJson, refOf(found, etag));
    } catch (e) {
      if (!(e instanceof DriveConflictError) || !found) throw e;
      // 412: someone else wrote — pull fresh, merge again, retry once.
      const fresh = await d.drive.download(token, found.id);
      const remote = parseBackup(fresh.json);
      const retryMeta = { appVersion: d.appVersion, deviceId: d.deviceId(), settings: settingsSnapshot(), now: d.now() };
      const retryMerged = mergeTables(serializeBackup(db, retryMeta), remote, {
        localOnboarded: getSettings().onboardingDone,
      });
      applyMerge(db, retryMerged);
      useSettings.getState().set(retryMerged.settings);
      const retryJson = JSON.stringify(
        serializeBackup(db, { ...retryMeta, settings: settingsSnapshot(), now: d.now() }),
      );
      uploaded = await d.drive.upload(token, retryJson, refOf(found, fresh.etag ?? found.etag ?? null));
    }

    useSettings.getState().set({
      lastSyncAt: d.now(),
      driveBackupFileId: uploaded.id,
      driveBackupEtag: uploaded.etag ?? null,
      lastSyncError: null,
    });
    // Photo binaries follow the JSON rows, lazily and wifi-first (T-083).
    // Best-effort: the backup already succeeded, so photo failures stay silent.
    try {
      await syncPhotos(reason);
    } catch {
      // syncPhotos never throws; this guards the seam override in tests.
    }
    return 'ok';
  } catch (e) {
    const code = toErrorCode(e);
    useSettings.getState().set({ lastSyncError: code });
    log('sync failed', code);
    return 'error';
  }
}

/** Debounced, single timer: each call replaces the pending one. Never throws. */
let timer: ReturnType<typeof setTimeout> | null = null;
let pendingReason: SyncReason = 'foreground';

export function scheduleSync(reason: SyncReason, delayMs = 0): void {
  pendingReason = reason;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void sync(pendingReason);
  }, delayMs);
}

/** Test seam: drop the pending scheduled sync. */
export function __cancelScheduledSync(): void {
  if (timer) clearTimeout(timer);
  timer = null;
}

/**
 * Fresh-install restore (onboarding "J'ai déjà une sauvegarde"): pull the
 * Drive backup and merge it locally. Returns `'nothing'` when the account has
 * no backup. Throws on failure (the caller shows the error toast) — unlike
 * `sync`, which never throws.
 */
export async function restoreFromDrive(): Promise<'restored' | 'nothing'> {
  const d = deps();
  const token = await d.getAccessToken();
  const found = await d.drive.find(token);
  if (!found) return 'nothing';
  const downloaded = await d.drive.download(token, found.id);
  const remote = parseBackup(downloaded.json);
  const db = await d.getDb();
  const meta = { appVersion: d.appVersion, deviceId: d.deviceId(), settings: settingsSnapshot(), now: d.now() };
  const merged = mergeTables(serializeBackup(db, meta), remote, {
    localOnboarded: getSettings().onboardingDone,
  });
  applyMerge(db, merged);
  useSettings.getState().set(merged.settings);
  useSettings.getState().set({
    lastSyncAt: d.now(),
    driveBackupFileId: found.id,
    driveBackupEtag: downloaded.etag ?? found.etag ?? null,
    lastSyncError: null,
  });
  return 'restored';
}

/** Delete the Drive backup file (Réglages, double-confirmed). Never throws. */
export async function deleteDriveBackup(): Promise<void> {
  const d = deps();
  try {
    const token = await d.getAccessToken();
    const fileId = getSettings().driveBackupFileId ?? (await d.drive.find(token))?.id ?? null;
    if (fileId) await d.drive.remove(token, fileId);
  } catch (e) {
    log('delete backup failed', e instanceof Error ? e.message : String(e));
  }
  useSettings.getState().set({
    driveBackupFileId: null,
    driveBackupEtag: null,
    lastSyncAt: null,
    lastSyncError: null,
  });
}
