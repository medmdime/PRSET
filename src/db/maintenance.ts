// Local data wipe for the settings danger zone (T-110, G-051).
// Deletes every row of every user table in one transaction, clears MMKV
// except `device.id`, resets settings, clears the image disk cache, deletes
// the documents media directories, clears the Strava secure-store keys and
// signs out of Google. It never touches the Drive backup (T-082 owns
// "Supprimer la sauvegarde Drive").

import { SYNCED_TABLES, personalRecords } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { clearTokens } from '@/integrations/strava/tokens';
import { kv } from '@/lib/mmkv';
import { useSettings } from '@/store/settings';

const DEVICE_KEY = 'device.id';

/** Best-effort image disk cache clear (native-only; no-op in tests). */
async function clearImageCache(): Promise<void> {
  try {
    const mod = (await import('expo-image')) as unknown as {
      Image?: { clearDiskCache?: () => Promise<void> };
    };
    await mod.Image?.clearDiskCache?.();
  } catch {
    // Native module unavailable (bun tests) — nothing cached there anyway.
  }
}

/**
 * Documents media subdirectories wiped with the local data (G-051): workout
 * photos, measurement and exercise images, avatars.
 */
export const WIPE_MEDIA_SUBDIRS = ['photos', 'measurements', 'exercises', 'avatars', 'profile', 'progress'] as const;

/**
 * Native wipe steps, injectable so bun tests can pass a fake: `expo-image`
 * aside, `expo-file-system` and `expo-secure-store` cannot load under bun
 * (the imports throw or never settle — same reason `strava/tokens.ts` and
 * `lib/media-cache.ts` use injectable backends).
 */
export interface WipePlatform {
  deleteMediaDirs(subdirs: readonly string[]): Promise<void>;
  clearStravaKeys(): Promise<void>;
  signOutGoogle(): Promise<void>;
}

const defaultPlatform: WipePlatform = {
  /** expo-file-system v57 `Directory.delete()` (legacy name `deleteAsync`). */
  async deleteMediaDirs(subdirs) {
    const { Directory, Paths } = await import('expo-file-system');
    for (const sub of subdirs) {
      try {
        const dir = new Directory(Paths.document, sub);
        if (dir.exists) dir.delete();
      } catch {
        // One missing or locked dir never blocks the wipe.
      }
    }
  },
  /** SecureStore-backed `clearTokens()` (`SecureStore.deleteItemAsync` under the hood). */
  async clearStravaKeys() {
    await clearTokens();
  },
  /** Google `signOut`: clears the local link, keeps the Drive backup file. */
  async signOutGoogle() {
    const { signOut } = await import('@/sync/google');
    await signOut();
  },
};

/**
 * Erase all local data after the danger-zone double confirmation.
 * Afterwards the app restarts into onboarding (settings are defaults).
 * The native tail (media dirs, Strava SecureStore keys, Google sign-out)
 * never throws and never touches the Drive backup file.
 */
export async function eraseLocalData(db: AppDb, platform: WipePlatform = defaultPlatform): Promise<void> {
  db.transaction((tx) => {
    for (const table of Object.values(SYNCED_TABLES)) {
      tx.delete(table).run();
    }
    tx.delete(personalRecords).run();
  });

  // Clear MMKV but keep the stable device id (sync quartet stamps).
  for (const key of kv().getAllKeys()) {
    if (key !== DEVICE_KEY) kv().remove(key);
  }
  useSettings.getState().reset();
  // H-022: the in-memory stores outlive the rows they mirror — without this
  // the « Séance en cours » banner and a running rest timer survive the wipe
  // until the next launch. Dynamic imports keep this module free of the
  // store graph (the stores import the repositories).
  try {
    const { useActiveWorkout } = await import('@/store/active-workout');
    useActiveWorkout.getState().clear();
  } catch {
    // Best-effort: a stale banner is the worst case, the rows are gone.
  }
  try {
    const { useTimer } = await import('@/store/timer');
    await useTimer.getState().skip();
  } catch {
    // Best-effort: the timer row was wiped with the tables above.
  }

  await clearImageCache();
  try {
    await platform.deleteMediaDirs([...WIPE_MEDIA_SUBDIRS]);
  } catch {
    // Best-effort: the SQLite wipe above is the source of truth.
  }
  try {
    await platform.clearStravaKeys();
  } catch {
    // Best-effort: a stale Strava grant is revoked on next launch anyway.
  }
  try {
    await platform.signOutGoogle();
  } catch {
    // signOut is already best-effort on the native calls; settings were reset above.
  }
}
