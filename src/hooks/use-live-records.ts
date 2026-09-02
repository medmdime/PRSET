import { useMemo } from 'react';

import { db } from '@/db/client';
import { getBests } from '@/db/repo/records';
import { detectRecords, recordSetIndices } from '@/domain/records';
import { useActiveWorkout } from '@/store/active-workout';
import type { MeasureType } from '@/domain/enums';
import type { WorkoutSet } from '@/db/schema';

export function useLiveRecords(workoutExerciseId: string, exerciseId: string, measureType: MeasureType, sets: WorkoutSet[]) {
  const workout = useActiveWorkout((s) => s.workout);
  const bests = useMemo(() => {
    try {
      return getBests(db as unknown as import('@/db/types').AppDb, exerciseId, { excludeWorkoutId: workout?.id });
    } catch {
      return null;
    }
  }, [workout?.id, exerciseId]);
  return useMemo(() => {
    if (!bests) return { indices: new Set<number>(), hits: [] as ReturnType<typeof detectRecords> };
    const likes = sets.map((s) => ({ setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM }));
    const hits = detectRecords(likes, measureType, bests);
    return { indices: recordSetIndices(hits), hits };
  }, [bests, measureType, sets]);
}
