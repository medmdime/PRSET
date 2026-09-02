import { useMemo } from 'react';

import { db } from '@/db/client';
import { previousPerformance } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';

export function usePreviousPerformance(exerciseId: string) {
  const workout = useActiveWorkout((s) => s.workout);
  return useMemo(() => {
    if (!exerciseId) return [];
    try {
      return previousPerformance(db as unknown as import('@/db/types').AppDb, exerciseId, { excludeWorkoutId: workout?.id });
    } catch {
      return [];
    }
  }, [exerciseId, workout?.id]);
}
