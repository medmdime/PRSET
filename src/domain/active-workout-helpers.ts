import type { WorkoutTree } from '@/db/repo/workouts';
import type { RoutineTree } from '@/db/repo/routines';

export function nextSupersetGroup(tree: WorkoutTree | null): number {
  if (!tree) return 1;
  const groups = tree.exercises.map((e) => e.supersetGroup).filter((g): g is number => g != null);
  return groups.length === 0 ? 1 : Math.max(...groups) + 1;
}

export function countSets(tree: WorkoutTree | null): number {
  if (!tree) return 0;
  return tree.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.deletedAt == null).length, 0);
}

export function targetsFromRoutine(
  routine: RoutineTree,
  weIdsByPosition: Record<number, string>,
): Record<string, { setId: string; repsMin?: number | null; repsMax?: number | null; weightKg?: number | null; rpe?: number | null; durationS?: number | null; distanceM?: number | null }[]> {
  const targets: Record<string, { setId: string; repsMin?: number | null; repsMax?: number | null; weightKg?: number | null; rpe?: number | null; durationS?: number | null; distanceM?: number | null }[]> = {};
  for (const ex of routine.exercises) {
    const weId = weIdsByPosition[ex.position];
    if (!weId) continue;
    targets[weId] = ex.sets.map((s) => ({
      setId: s.id,
      repsMin: s.targetRepsMin,
      repsMax: s.targetRepsMax,
      weightKg: s.targetWeightKg,
      rpe: s.targetRpe,
      durationS: s.targetDurationS,
      distanceM: s.targetDistanceM,
    }));
  }
  return targets;
}
