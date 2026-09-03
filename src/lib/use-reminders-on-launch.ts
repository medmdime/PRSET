import { useEffect } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';
import { getSettings } from '@/store/settings';
import { useUiStore } from '@/store/ui';
import i18n from '@/i18n';

import { applyStreakReminder, applyWeighInReminder, applyWorkoutReminder } from './reminders';

/**
 * Re-apply reminders on launch and on foreground (T-062): the streak nudge
 * is recomputed from this week's workouts, and the two weekly reminders are
 * re-applied — idempotent (cancel-before-schedule, same ids per kind), so an
 * OS purge never leaves stale or duplicated notifications behind.
 */
async function reapplyAll(): Promise<void> {
  const s = getSettings();
  const t = i18n.t.bind(i18n);
  await applyWorkoutReminder(s.notifWorkoutReminders, {
    title: t('notif.workout.title'),
    body: t('notif.workout.body'),
  });
  await applyWeighInReminder(s.notifWeighIn, {
    title: t('notif.weighin.title'),
    body: t('notif.weighin.body'),
  });
  if (s.notifStreak) {
    await applyStreakReminder(db, s, { title: t('notif.streak.title'), body: t('notif.streak.body') });
  }
}

export function useRemindersOnLaunch(): void {
  const dbReady = useUiStore((s) => s.dbReady);
  useEffect(() => {
    if (!dbReady) return;
    void reapplyAll().catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reapplyAll().catch(() => {});
    });
    return () => sub.remove();
  }, [dbReady]);
}
