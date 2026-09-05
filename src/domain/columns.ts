import type { MeasureType } from '@/domain/enums';

export type Column = { key: string; label: string; width: number };

export function columnsFor(measureType: MeasureType, weightLabel: string): Column[] {
  // K-007: tightened to fit a 393-pt phone — SÉRIE 52 (num min 20 + pill 28),
  // inputs 52, duration 64, ✓ 40. PRÉCÉDENT keeps its width as a fallback but
  // SetTable renders it flexible (it absorbs the measured row width).
  if (measureType === 'duration') return [{ key: 'set', label: 'workout.columns.set', width: 52 }, { key: 'time', label: 'workout.columns.time', width: 64 }];
  if (measureType === 'cardio') return [{ key: 'set', label: 'workout.columns.set', width: 52 }, { key: 'km', label: 'workout.columns.km', width: 52 }, { key: 'time', label: 'workout.columns.time', width: 52 }];
  if (measureType === 'reps') return [{ key: 'set', label: 'workout.columns.set', width: 52 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'plusKg', label: 'workout.columns.plusKg', width: 52 }, { key: 'reps', label: 'workout.columns.reps', width: 52 }, { key: 'check', label: 'workout.columns.check', width: 40 }];
  if (measureType === 'assisted') return [{ key: 'set', label: 'workout.columns.set', width: 52 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'minusKg', label: 'workout.columns.minusKg', width: 52 }, { key: 'reps', label: 'workout.columns.reps', width: 52 }, { key: 'check', label: 'workout.columns.check', width: 40 }];
  return [{ key: 'set', label: 'workout.columns.set', width: 52 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'kg', label: weightLabel, width: 52 }, { key: 'reps', label: 'workout.columns.reps', width: 52 }, { key: 'check', label: 'workout.columns.check', width: 40 }];
}
