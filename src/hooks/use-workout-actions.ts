import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { db } from '@/db/client';
import { deleteWorkout, restoreWorkout } from '@/db/repo/workouts';
import type { StravaState } from '@/domain/enums';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';

// Shared Modifier / Supprimer / Répéter actions for the workout detail
// (T-051) and the home card menu (T-050) — T-024.
export function useWorkoutActions() {
  const { t } = useTranslation();
  const router = useRouter();

  /** « Modifier » → load the completed workout as an edit draft → /logger. */
  const editWorkout = async (id: string) => {
    if (useActiveWorkout.getState().workout) {
      const choice = await confirm({
        title: t('workout.repeat.activeExists.title'),
        body: t('workout.repeat.activeExists.body'),
        confirmLabel: t('workout.alreadyActiveResume'),
        cancelLabel: t('common.cancel'),
      });
      if (choice) router.push('/logger' as never);
      return;
    }
    try {
      await useActiveWorkout.getState().loadForEdit(id);
      router.push('/logger' as never);
    } catch {
      showToast({ message: t('common.error') });
    }
  };

  /**
   * « Supprimer » → ConfirmDialog (title « Supprimer la séance ? », body
   * stats + Strava warning when sent) → soft-delete + records recompute.
   * Returns true when the workout was deleted.
   */
  const removeWorkout = async (id: string, stravaState?: StravaState) => {
    const body =
      stravaState === 'sent' ? `${t('workoutDetail.deleteBody')}\n${t('strava.deleteWarning')}` : t('workoutDetail.deleteBody');
    const ok = await confirm({
      title: t('workoutDetail.deleteTitle'),
      body,
      confirmLabel: t('workout.delete.confirm'),
      cancelLabel: t('common.cancel'),
      destructive: true,
    });
    if (ok) {
      deleteWorkout(db, id);
      showToast({ message: t('home.deletedToast'), durationMs: 5000, action: { label: t('common.undo'), onPress: () => restoreWorkout(db, id) } });
      return true;
    }
    return false;
  };

  /** « Répéter la séance » → new active workout, previous values as targets. */
  const repeatWorkout = async (id: string) => {
    if (useActiveWorkout.getState().workout) {
      const choice = await confirm({
        title: t('workout.repeat.activeExists.title'),
        body: t('workout.repeat.activeExists.body'),
        confirmLabel: t('workout.alreadyActiveResume'),
        cancelLabel: t('common.cancel'),
      });
      if (choice) router.push('/logger' as never);
      return;
    }
    try {
      await useActiveWorkout.getState().repeatWorkout(id);
      router.push('/logger' as never);
    } catch {
      showToast({ message: t('common.error') });
    }
  };

  return { editWorkout, removeWorkout, repeatWorkout };
}
