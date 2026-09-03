// Workout / measurement CSV export (spec 09 › Données) — pure, RN-free.
//
// The workout column set matches Hevy's export so the file round-trips through
// the T-071 importer. Weights are always exported in kg (the column says kg)
// and distances in km, regardless of the display unit; dates are ISO 8601 in
// local time.

import { format } from 'date-fns';
import Papa from 'papaparse';

import type { WeightUnit } from '@/domain/calc';
import type { MeasurementKind, SetType } from '@/domain/enums';
import type { BodyMeasurement } from '@/db/schema';

/** One joined row: workouts ⋈ workout_exercises ⋈ workout_sets (see `exportRows`). */
export interface ExportRow {
  workoutTitle: string;
  startedAt: number;
  endedAt: number | null;
  workoutDescription: string | null;
  exerciseId: string;
  supersetGroup: number | null;
  exerciseNote: string | null;
  setIndex: number;
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  distanceM: number | null;
  durationS: number | null;
  rpe: number | null;
}

/** Hevy-compatible column order (ticket T-072 §1). */
export const WORKOUT_CSV_COLUMNS = [
  'title',
  'start_time',
  'end_time',
  'description',
  'exercise_title',
  'superset_id',
  'exercise_notes',
  'set_index',
  'set_type',
  'weight_kg',
  'reps',
  'distance_km',
  'duration_seconds',
  'rpe',
] as const;

/** Measurement column order (ticket T-072 §1). */
export const MEASUREMENT_CSV_COLUMNS = ['kind', 'value', 'unit', 'measured_at', 'note'] as const;

/** PRSET set type → Hevy set_type label. */
export const SET_TYPE_TO_HEVY: Record<SetType, 'warmup' | 'normal' | 'failure' | 'dropset'> = {
  W: 'warmup',
  N: 'normal',
  F: 'failure',
  D: 'dropset',
};

/** ISO 8601 in local time (spec: "dates en heure locale"). */
export function formatLocal(t: number): string {
  return format(t, "yyyy-MM-dd'T'HH:mm:ss");
}

/** Canonical unit of a measurement kind (weights are stored in kg, lengths in cm). */
export function measurementUnit(kind: MeasurementKind): string {
  if (kind === 'weight') return 'kg';
  if (kind === 'bodyfat') return '%';
  return 'cm';
}

/**
 * One CSV row per set, Hevy-compatible columns (spec 09 › Données).
 * `unit` is the display unit: values stay in kg/km regardless (the columns say
 * kg / km), so it only documents the caller's context.
 */
export function workoutsToCsv(
  rows: ExportRow[],
  resolveName: (exerciseId: string) => string,
  unit: WeightUnit,
): string {
  void unit;
  const data = rows.map((r) => ({
    title: r.workoutTitle,
    start_time: formatLocal(r.startedAt),
    end_time: r.endedAt != null ? formatLocal(r.endedAt) : '',
    description: r.workoutDescription ?? '',
    exercise_title: resolveName(r.exerciseId),
    superset_id: r.supersetGroup != null ? String(r.supersetGroup) : '',
    exercise_notes: r.exerciseNote ?? '',
    set_index: r.setIndex,
    set_type: SET_TYPE_TO_HEVY[r.setType],
    weight_kg: r.weightKg ?? '',
    reps: r.reps ?? '',
    distance_km: r.distanceM != null ? r.distanceM / 1000 : '',
    duration_seconds: r.durationS ?? '',
    rpe: r.rpe ?? '',
  }));
  return Papa.unparse({ fields: [...WORKOUT_CSV_COLUMNS], data });
}

/** One CSV row per measurement: kind,value,unit,measured_at,note. */
export function measurementsToCsv(rows: BodyMeasurement[]): string {
  const data = rows.map((r) => ({
    kind: r.kind,
    value: r.value,
    unit: measurementUnit(r.kind as MeasurementKind),
    measured_at: formatLocal(r.measuredAt),
    note: r.note ?? '',
  }));
  return Papa.unparse({ fields: [...MEASUREMENT_CSV_COLUMNS], data });
}

/** Cache file names for the share sheet (ticket T-072 §2). */
export function exportFileName(kind: 'workouts' | 'measurements' | 'backup', at: number = Date.now()): string {
  const day = format(at, 'yyyy-MM-dd');
  if (kind === 'backup') return `prset-backup-${day}.json`;
  if (kind === 'measurements') return `prset-measurements-${day}.csv`;
  return `prset-workouts-${day}.csv`;
}
