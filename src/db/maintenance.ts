// Local data wipe for the settings danger zone (T-110).
// Deletes every row of every user table in one transaction, clears MMKV
// except `device.id`, resets settings and clears the image disk cache.
// It never touches the Drive backup (T-082 owns "Supprimer la sauvegarde Drive").

import { SYNCED_TABLES, personalRecords } from '@/db/schema';
import type { AppDb } from '@/db/types';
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
 * Erase all local data after the danger-zone double confirmation.
 * Afterwards the app restarts into onboarding (settings are defaults).
 */
export async function eraseLocalData(db: AppDb): Promise<void> {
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

  await clearImageCache();
}
