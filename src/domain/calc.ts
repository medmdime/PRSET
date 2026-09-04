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

/** Past-log chrono (spec 03 §3.2): "—" until an end time is set, else the duration. */
export const pastChronoLabel = (startedAt: number, endedAt: number | null | undefined): string =>
  endedAt == null ? '—' : formatChrono(workoutDurationS(startedAt, endedAt));

/** "1 h 12" / "48 min" for stat chips and Strava descriptions; under a minute shows "< 1 min" (G-069). */
export const formatDurationHuman = (totalSeconds: number, locale: 'fr' | 'en' = 'fr'): string => {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 60) return '< 1 min';
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h === 0) return `${m} min`;
  return locale === 'fr' ? `${h} h ${String(m).padStart(2, '0')}` : `${h}h ${String(m).padStart(2, '0')}m`;
};

/**
 * Format a weight for display in the user's unit.
 * French locale: decimal comma, narrow-no-break-space thousands.
 * - Volume mode (`tonnes: true`, chips/counters): compact — kg ≥ 10 000 kg
 *   renders as tonnes with 1 decimal ("12,4 t", spec 06.3), anything below and
 *   any lb volume renders with 0 decimals ("8 540 kg", "18 342 lb").
 * - Point mode (default: per-set weights, record values, deltas): at most 1
 *   decimal ("70,5 lb", "60 kg").
 */
export const formatWeight = (kg: number, unit: WeightUnit = 'kg', opts: { tonnes?: boolean; locale?: 'fr' | 'en' } = {}): string => {
  const locale = opts.locale ?? 'fr';
  const v = kgToUnit(kg, unit);
  if (opts.tonnes) {
    if (unit === 'kg' && kg >= 10_000) {
      return `${formatNumber(kg / 1000, locale, 1)} t`;
    }
    return `${formatNumber(v, locale, 0)} ${unit}`;
  }
  const decimals = Number.isInteger(v) ? 0 : 1;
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

/** "80 × 8" (previous-performance cell), "+20 × 8" for weighted bodyweight, "−15 × 8" for assisted. Weights show at most 1 decimal (G-066). */
export const formatSetShort = (s: { weightKg: number | null; reps: number | null; durationS?: number | null; distanceM?: number | null }, measureType: MeasureType, unit: WeightUnit = 'kg'): string => {
  const w = s.weightKg == null ? null : formatNumber(kgToUnit(s.weightKg, unit), 'fr', 1);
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

/** MET value used for the Health strength-training energy estimate (spec 09 › Intégrations, T-113). */
export const HEALTH_STRENGTH_MET = 6;

/** Fallback body weight (kg) when no weigh-in exists yet (T-113). */
export const HEALTH_FALLBACK_WEIGHT_KG = 75;

/**
 * Estimated workout energy: `kcal = 6 MET × weightKg × hours` (spec 09 › Intégrations).
 * Stated verbatim in the Health card caption (`health.kcalCaption`).
 */
export const estimateKcal = (weightKg: number, durationS: number): number => {
  if (!(weightKg > 0) || !(durationS > 0)) return 0;
  return (HEALTH_STRENGTH_MET * weightKg * durationS) / 3600;
};

export interface HealthWeightPoint {
  kg: number;
  at: number;
}

/**
 * No-loop import rule (spec 07.5, T-113): a weight read from Health is
 * imported only when it is strictly newer than the last local weigh-in AND
 * differs from it. A weight PRSET just wrote back shares the local timestamp
 * (or value within the same minute), so it is never re-imported.
 */
export const shouldImportHealthWeight = (local: HealthWeightPoint | null, remote: HealthWeightPoint | null): boolean => {
  if (remote == null || !(remote.kg > 0)) return false;
  if (local == null) return true;
  if (remote.at <= local.at) return false;
  if (Math.abs(remote.at - local.at) < 60_000 && Math.abs(remote.kg - local.kg) < 0.05) return false;
  return true;
};
