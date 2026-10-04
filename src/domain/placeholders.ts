import type { WorkoutSet } from '@/db/schema';

import type { MeasureType } from './enums';

type Target = { weightKg?: number | null; repsMin?: number | null; repsMax?: number | null; durationS?: number | null; distanceM?: number | null; rpe?: number | null } | null;

export function placeholderFor(
  field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe',
  target: Target,
  previous: WorkoutSet | null,
  previousAsPlaceholder: boolean,
): number | null {
  const usePrevious = previousAsPlaceholder ? previous : null;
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

/** The value fields of a set, as stored. */
export interface SetValues {
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
}

/**
 * The values a set takes when it is validated without typing: every empty
 * field falls back to its placeholder (target, or previous performance when
 * the setting allows it). Only the fields that change are returned.
 */
export function fillFromPlaceholders(
  set: Partial<SetValues>,
  target: Target,
  previous: WorkoutSet | null,
  previousAsPlaceholder: boolean,
): Partial<SetValues> {
  const fill: Partial<SetValues> = {};
  const weight = set.weightKg == null ? placeholderFor('weight', target, previous, previousAsPlaceholder) : null;
  const reps = set.reps == null ? placeholderFor('reps', target, previous, previousAsPlaceholder) : null;
  const duration = set.durationS == null ? placeholderFor('duration', target, previous, previousAsPlaceholder) : null;
  const distance = set.distanceM == null ? placeholderFor('distance', target, previous, previousAsPlaceholder) : null;
  if (weight != null) fill.weightKg = weight;
  if (reps != null) fill.reps = reps;
  if (duration != null) fill.durationS = duration;
  if (distance != null) fill.distanceM = distance;
  return fill;
}

/**
 * True when a set carries what its measure type needs to mean something:
 * reps for anything counted in repetitions, a duration for timed work, a
 * distance or a duration for cardio. A set without it is an empty row, and
 * an empty row is never saved as a completed set.
 */
export function hasLoggableValues(set: Partial<SetValues>, measureType: MeasureType): boolean {
  if (measureType === 'duration') return set.durationS != null;
  if (measureType === 'cardio') return set.distanceM != null || set.durationS != null;
  return set.reps != null;
}

export function repsLabelFor(target: Target): string | null {
  if (!target?.repsMin) return null;
  if (target.repsMin === target.repsMax) return String(target.repsMin);
  if (target.repsMax != null) return `${target.repsMin}–${target.repsMax}`;
  return String(target.repsMin);
}
