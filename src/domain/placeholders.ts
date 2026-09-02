import type { WorkoutSet } from '@/db/schema';

type Target = { weightKg?: number | null; repsMin?: number | null; repsMax?: number | null; durationS?: number | null; distanceM?: number | null; rpe?: number | null } | null;

export function placeholderFor(
  field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe',
  target: Target,
  previous: WorkoutSet | null,
): number | null {
  if (field === 'weight' && target?.weightKg != null) return target.weightKg;
  if (field === 'reps' && target?.repsMin != null && target.repsMin === target.repsMax) return target.repsMin;
  if (field === 'duration' && target?.durationS != null) return target.durationS;
  if (field === 'distance' && target?.distanceM != null) return target.distanceM;
  if (field === 'rpe' && target?.rpe != null) return target.rpe;
  if (!previous) return null;
  if (field === 'weight') return previous.weightKg;
  if (field === 'reps') return previous.reps;
  if (field === 'duration') return previous.durationS;
  if (field === 'distance') return previous.distanceM;
  if (field === 'rpe') return previous.rpe;
  return null;
}
