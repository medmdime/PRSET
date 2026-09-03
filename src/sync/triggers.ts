// Sync triggers (docs/ARCHITECTURE.md §5, ticket T-082): foreground after
// 10 min of quiet, and 30 s after a workout is saved. Both are debounced
// through `scheduleSync` — the UI never waits. Mount once with
// `useSyncTriggers()` (root layout); call `notifyWorkoutSaved()` from the
// summary save handler (T-021).

import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { log } from '@/lib/log';
import { getSettings } from '@/store/settings';

import { scheduleSync } from './engine';

/** Quiet period before a foreground transition earns a sync. */
export const FOREGROUND_MIN_INTERVAL_MS = 10 * 60 * 1000;
/** Small delay so the UI settles before the sync starts. */
export const FOREGROUND_DELAY_MS = 2000;
/** Debounce after a save: the user may edit the summary right after. */
export const WORKOUT_SAVED_DELAY_MS = 30_000;

/** Save hook for the summary screen: a sync follows ~30 s later. */
export function notifyWorkoutSaved(): void {
  if (!getSettings().syncEnabled) return;
  scheduleSync('workout-saved', WORKOUT_SAVED_DELAY_MS);
}

/**
 * Mount once from the root layout. On every return to the foreground, a sync
 * is scheduled when the last one is older than 10 min. Manual backups always
 * run regardless of these gates (see `engine.sync`).
 */
export function useSyncTriggers(): void {
  useEffect(() => {
    const onChange = (state: AppStateStatus): void => {
      if (state !== 'active') return;
      const { lastSyncAt, syncEnabled, googleAccountEmail } = getSettings();
      if (!syncEnabled || !googleAccountEmail) return;
      if (Date.now() - (lastSyncAt ?? 0) > FOREGROUND_MIN_INTERVAL_MS) {
        log('foreground trigger');
        scheduleSync('foreground', FOREGROUND_DELAY_MS);
      }
    };
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, []);
}
