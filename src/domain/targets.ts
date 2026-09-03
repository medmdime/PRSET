import { formatChrono, formatNumber, kgToUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';

export function formatTarget(set: { targetRepsMin?: number | null; targetRepsMax?: number | null; targetWeightKg?: number | null; targetRpe?: number | null; targetDurationS?: number | null; targetDistanceM?: number | null; setType?: string }, measureType: MeasureType, unit: 'kg' | 'lb' = 'kg'): string {
  const rpe = set.targetRpe != null ? ` RPE ${String(set.targetRpe).replace('.', ',')}` : '';
  const prefix = set.setType === 'W' ? 'W ' : '';
  if (measureType === 'duration') {
    const d = set.targetDurationS != null ? formatChrono(set.targetDurationS) : '—';
    return `${prefix}${d}${rpe}`;
  }
  if (measureType === 'cardio') {
    const km = set.targetDistanceM != null ? formatNumber(set.targetDistanceM / 1000, 'fr', 2) : '—';
    const tm = set.targetDurationS != null ? formatChrono(set.targetDurationS) : '—';
    return `${prefix}${km} km · ${tm}${rpe}`;
  }
  const reps = set.targetRepsMin != null && set.targetRepsMax != null
    ? set.targetRepsMin === set.targetRepsMax
      ? String(set.targetRepsMin)
      : `${set.targetRepsMin}–${set.targetRepsMax}`
    : set.targetRepsMin != null
      ? String(set.targetRepsMin)
      : '—';
  const weight = set.targetWeightKg != null ? ` × ${formatNumber(kgToUnit(set.targetWeightKg, unit), 'fr', 2)} ${unit}` : '';
  return `${prefix}${reps}${weight}${rpe}`;
}
