import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import type { WorkoutTree } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';

// F-010 §3: the finish flow (unvalidated-sets dialog + prepareSummary) shared
// by the logger header "Terminer" and the footer, extracted from the route.
export function useFinishWorkout(workout: WorkoutTree | null) {
  const router = useRouter();
  return useCallback(async () => {
    if (!workout) return;
    const uncompleted = workout.exercises.flatMap((we) => we.sets).filter((s) => !s.completed).length;
    if (uncompleted > 0) {
      const { confirmUnvalidated } = await import('@/components/logger/UnvalidatedSetsDialog');
      const choice = await confirmUnvalidated(uncompleted);
      if (choice === 'continue') return;
      if (choice === 'validateAll') useActiveWorkout.getState().setFinishOptions({ completeAll: true });
      if (choice === 'removeThem') useActiveWorkout.getState().setFinishOptions({ dropUncompleted: true });
    } else {
      useActiveWorkout.getState().setFinishOptions(null);
    }
    useActiveWorkout.getState().prepareSummary();
    router.push('/logger/summary' as never);
  }, [workout, router]);
}