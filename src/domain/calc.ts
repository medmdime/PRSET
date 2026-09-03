// Single source of truth for every formula in the app (spec 03.13).
// Pure functions, no I/O. Tested in calc.test.ts.

import type { MeasureType, SetType } from './enums';

export const KG_PER_LB = 0.45359237;
export const KM_PER_MILE = 1.609344;
export const CM_PER_INCH = 2.54;

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';
export type LengthUnit = 'cm' | 'in';

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;
export const kgToUnit = (kg: number, unit: WeightUnit) => (unit === 'lb' ? kgToLb(kg) : kg);
export const unitToKg = (value: number, unit: WeightUnit) => (unit === 'lb' ? lbToKg(value) : value);
export const mToUnit = (m: number, unit: DistanceUnit) => (unit === 'mi' ? m / 1000 / KM_PER_MILE : m / 1000);
export const cmToUnit = (cm: number, unit: LengthUnit) => (unit === 'in' ? cm / CM_PER_INCH : cm);
export const unitToCm = (value: number, unit: LengthUnit) => (unit === 'in' ? value * CM_PER_INCH : value);

/** Round to the nearest `step` (e.g. 2.5 kg, 1.25 kg, 0.5 for RPE). */
export const roundToStep = (value: number, step: number) => Math.round(value / step) * step;

export interface SetLike {
  setType: SetType;
  completed: boolean;
  weightKg: number | null;
  reps: number | null;
  durationS?: number | null;
  distanceM?: number | null;
}

/** A set counts for volume and records only if validated and not a warm-up (spec 03.13). */
export const isWorkingSet = (s: SetLike) => s.completed && s.setType !== 'W';

/**
 * Volume of one set in kg.
 * - weight_reps: weight × reps
 * - reps (bodyweight): added weight × reps (bodyweight itself is NOT counted in V1)
 * - assisted: 0 (assistance is not lifted load)
 * - duration / cardio: 0
 */
export const setVolumeKg = (s: SetLike, measureType: MeasureType = 'weight_reps'): number => {
  if (!isWorkingSet(s)) return 0;
  if (measureType === 'weight_reps' || measureType === 'reps') {
    return (s.weightKg ?? 0) * (s.reps ?? 0);
  }
  return 0;
};

export const workoutVolumeKg = (sets: { set: SetLike; measureType: MeasureType }[]) =>
  sets.reduce((acc, { set, measureType }) => acc + setVolumeKg(set, measureType), 0);

/**
 * Estimated 1RM (Epley): weight × (1 + reps / 30).
 * Applied to sets ≤ 12 reps only; returns null otherwise (spec 03.13).
 * For reps == 1 the estimate is the weight itself.
 */
export const epley1RM = (weightKg: number, reps: number): number | null => {
  if (!(weightKg > 0) || !(reps > 0) || reps > 12) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
};

/** Duration in seconds = end − start (spec 03.13, no pause deduction in V1). */
export const workoutDurationS = (startedAt: number, endedAt: number) => Math.max(0, Math.round((endedAt - startedAt) / 1000));

/** "1:12:08" or "23:41" for the workout chrono (tabular). */
export const formatChrono = (totalSeconds: number): string => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
};

/** "1 h 12" / "48 min" for stat chips and Strava descriptions. */
export const formatDurationHuman = (totalSeconds: number, locale: 'fr' | 'en' = 'fr'): string => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h === 0) return `${m} min`;
  return locale === 'fr' ? `${h} h ${String(m).padStart(2, '0')}` : `${h}h ${String(m).padStart(2, '0')}m`;
};

/**
 * Format a weight for display in the user's unit.
 * French locale: decimal comma, thin-space thousands, "12 450 kg", "12,4 t" above 10 000 kg (spec 06.3).
 */
export const formatWeight = (kg: number, unit: WeightUnit = 'kg', opts: { tonnes?: boolean; locale?: 'fr' | 'en' } = {}): string => {
  const locale = opts.locale ?? 'fr';
  const v = kgToUnit(kg, unit);
  if (opts.tonnes && unit === 'kg' && kg >= 10_000) {
    return `${formatNumber(kg / 1000, locale, 1)} t`;
  }
  const decimals = Number.isInteger(Math.round(v * 100) / 100) ? 0 : v * 10 === Math.round(v * 10) ? 1 : 2;
  return `${formatNumber(v, locale, decimals)} ${unit}`;
};

export const formatNumber = (value: number, locale: 'fr' | 'en' = 'fr', maxDecimals = 2): string => {
  const fixed = value.toFixed(maxDecimals);
  const [intPart, decPart] = fixed.split('.');
  const trimmedDec = (decPart ?? '').replace(/0+$/, '');
  const groupSep = locale === 'fr' ? ' ' : ',';
  const decSep = locale === 'fr' ? ',' : '.';
  const grouped = intPart!.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  return trimmedDec.length ? `${grouped}${decSep}${trimmedDec}` : grouped;
};

/** "80 × 8" (previous-performance cell), "+20 × 8" for weighted bodyweight, "−15 × 8" for assisted. */
export const formatSetShort = (s: { weightKg: number | null; reps: number | null; durationS?: number | null; distanceM?: number | null }, measureType: MeasureType, unit: WeightUnit = 'kg'): string => {
  const w = s.weightKg == null ? null : formatNumber(kgToUnit(s.weightKg, unit), 'fr', 2);
  switch (measureType) {
    case 'weight_reps':
      return `${w ?? '—'} × ${s.reps ?? '—'}`;
    case 'reps':
      return s.weightKg ? `+${w} × ${s.reps ?? '—'}` : `${s.reps ?? '—'} reps`;
    case 'assisted':
      return s.weightKg ? `−${w} × ${s.reps ?? '—'}` : `${s.reps ?? '—'} reps`;
    case 'duration':
      return formatChrono(s.durationS ?? 0);
    case 'cardio':
      return `${formatNumber((s.distanceM ?? 0) / 1000, 'fr', 2)} km · ${formatChrono(s.durationS ?? 0)}`;
  }
};

/** Estimated routine duration ≈ sets × (45 s + average rest) (spec 04.3). */
export const estimateRoutineDurationS = (setCount: number, avgRestS: number) => Math.round(setCount * (45 + avgRestS));
