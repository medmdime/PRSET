import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';

// F-010 §3: the "already active workout" guard shared by the three start
// handlers of the hub (empty / repeat / routine), extracted from the route.
export function useGuardedWorkoutStart() {
  const { t } = useTranslation();
  const router = useRouter();

  const resumeOrReplace = async (): Promise<boolean> => {
    if (useActiveWorkout.getState().workout) {
      const ok = await confirm({
        title: t('workout.alreadyActiveTitle'),
        body: t('workout.inProgressHint'),
        confirmLabel: t('workout.alreadyActiveReplace'),
        cancelLabel: t('workout.alreadyActiveResume'),
      });
      if (!ok) {
        router.push('/logger' as never);
        return false;
      }
      await useActiveWorkout.getState().abandon();
    }
    return true;
  };
  const report = (e: unknown) => {
    const msg = e instanceof Error ? e.message : String(e);
    showToast({ message: msg });
  };

  const handleStartEmpty = async () => {
    if (!(await resumeOrReplace())) return;
    try {
      await useActiveWorkout.getState().startEmpty();
      router.push('/logger' as never);
    } catch (e) {
      report(e);
    }
  };
  const handleRepeat = async () => {
    if (!(await resumeOrReplace())) return;
    try {
      const res = await useActiveWorkout.getState().repeatLast();
      if (!res) return;
      router.push('/logger' as never);
    } catch (e) {
      report(e);
    }
  };
  const handleStartRoutine = async (routineId: string) => {
    if (!(await resumeOrReplace())) return;
    try {
      await useActiveWorkout.getState().startFromRoutine(routineId);
      router.push('/logger' as never);
    } catch (e) {
      report(e);
    }
  };

  return { handleStartEmpty, handleStartRoutine, handleRepeat };
}