import type { WorkoutSet } from '@/db/schema';
import { getSettings } from '@/store/settings';

type Target = { weightKg?: number | null; repsMin?: number | null; repsMax?: number | null; durationS?: number | null; distanceM?: number | null; rpe?: number | null } | null;

export function placeholderFor(
  field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe',
  target: Target,
  previous: WorkoutSet | null,
): number | null {
  const usePrevious = getSettings().previousAsPlaceholder ? previous : null;
  if (field === 'weight') {
    if (usePrevious?.weightKg != null) return usePrevious.weightKg;
    if (target?.weightKg != null) return target.weightKg;
    return null;
  }
  if (field === 'reps') {
    if (target?.repsMin != null) {
      if (target.repsMin === target.repsMax) return target.repsMin;
      if (usePrevious?.reps != null && usePrevious.reps >= target.repsMin && usePrevious.reps <= (target.repsMax ?? target.repsMin)) return usePrevious.reps;
      return target.repsMin;
    }
    if (usePrevious?.reps != null) return usePrevious.reps;
    return null;
  }
  if (field === 'duration') {
    if (usePrevious?.durationS != null) return usePrevious.durationS;
    if (target?.durationS != null) return target.durationS;
    return null;
  }
  if (field === 'distance') {
    if (usePrevious?.distanceM != null) return usePrevious.distanceM;
    if (target?.distanceM != null) return target.distanceM;
    return null;
  }
  if (field === 'rpe') {
    if (usePrevious?.rpe != null) return usePrevious.rpe;
    if (target?.rpe != null) return target.rpe;
    return null;
  }
  return null;
}

export function repsLabelFor(target: Target): string | null {
  if (!target?.repsMin) return null;
  if (target.repsMin === target.repsMax) return String(target.repsMin);
  if (target.repsMax != null) return `${target.repsMin}–${target.repsMax}`;
  return String(target.repsMin);
}
