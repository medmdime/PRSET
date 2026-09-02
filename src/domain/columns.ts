import type { MeasureType } from '@/domain/enums';

export type Column = { key: string; label: string; width: number };

export function columnsFor(measureType: MeasureType, weightLabel: string): Column[] {
  if (measureType === 'duration') return [{ key: 'set', label: 'workout.columns.set', width: 40 }, { key: 'time', label: 'workout.columns.time', width: 96 }];
  if (measureType === 'cardio') return [{ key: 'set', label: 'workout.columns.set', width: 40 }, { key: 'km', label: 'workout.columns.km', width: 64 }, { key: 'time', label: 'workout.columns.time', width: 64 }];
  if (measureType === 'reps') return [{ key: 'set', label: 'workout.columns.set', width: 40 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'plusKg', label: 'workout.columns.plusKg', width: 64 }, { key: 'reps', label: 'workout.columns.reps', width: 64 }, { key: 'check', label: 'workout.columns.check', width: 48 }];
  if (measureType === 'assisted') return [{ key: 'set', label: 'workout.columns.set', width: 40 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'minusKg', label: 'workout.columns.minusKg', width: 64 }, { key: 'reps', label: 'workout.columns.reps', width: 64 }, { key: 'check', label: 'workout.columns.check', width: 48 }];
  return [{ key: 'set', label: 'workout.columns.set', width: 40 }, { key: 'previous', label: 'workout.columns.previous', width: 96 }, { key: 'kg', label: weightLabel, width: 64 }, { key: 'reps', label: 'workout.columns.reps', width: 64 }, { key: 'check', label: 'workout.columns.check', width: 48 }];
}
