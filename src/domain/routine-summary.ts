import { formatChrono, formatNumber, kgToUnit, type WeightUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';

/** The target fields of a routine set or a program set (spec 04.2). */
export interface TargetSetLike {
  setType?: string | null;
  targetRepsMin?: number | null;
  targetRepsMax?: number | null;
  targetWeightKg?: number | null;
  targetRpe?: number | null;
  targetDurationS?: number | null;
  targetDistanceM?: number | null;
}

/** What the main figure of a target counts: reps need a unit word, the two others carry their own. */
export type TargetKind = 'reps' | 'duration' | 'distance';

export interface SetsSummary {
  /** warm-up sets (type W) */
  warmups: number;
  /** every other set: normal, failure, drop */
  work: number;
  /** the span of the work-set targets, e.g. "8–12", "1:00", "5 km"; null when no set has one */
  range: string | null;
  kind: TargetKind;
}

export interface TargetParts {
  /** main figure without its unit word: "8–12", "1:00", "5 km"; null when the set has no target */
  main: string | null;
  kind: TargetKind;
  /** secondary figures in reading order: "80 kg", "25:00", "RPE 8,5" */
  extras: string[];
}

const span = (min: number, max: number, format: (n: number) => string): string => (min === max ? format(min) : `${format(min)}–${format(max)}`);

const km = (m: number, locale: 'fr' | 'en'): string => `${formatNumber(m / 1000, locale, 2)} km`;

/** Reps bounds of one set: a lone min or max counts as a fixed target. */
function repsBounds(set: TargetSetLike): [number, number] | null {
  const lo = set.targetRepsMin ?? set.targetRepsMax;
  const hi = set.targetRepsMax ?? set.targetRepsMin;
  return lo != null && hi != null ? [Math.min(lo, hi), Math.max(lo, hi)] : null;
}

/** Which figure leads for a measure type; cardio leads with distance and falls back to time (spec 03.4). */
function leadKind(sets: TargetSetLike[], measureType: MeasureType): TargetKind {
  if (measureType === 'duration') return 'duration';
  if (measureType === 'cardio') return sets.some((s) => s.targetDistanceM != null) ? 'distance' : 'duration';
  return 'reps';
}

/**
 * One line for a whole exercise of a routine (spec 04.3): warm-up count,
 * work-set count and the span of the work targets. Warm-ups never widen the
 * span; an exercise made of warm-ups only falls back to them.
 */
export function summarizeSets(sets: TargetSetLike[], measureType: MeasureType, locale: 'fr' | 'en' = 'fr'): SetsSummary {
  const workSets = sets.filter((s) => s.setType !== 'W');
  const warmups = sets.length - workSets.length;
  const basis = workSets.length > 0 ? workSets : sets;
  const kind = leadKind(basis, measureType);
  const bounds: [number, number][] = [];
  for (const s of basis) {
    if (kind === 'reps') {
      const b = repsBounds(s);
      if (b) bounds.push(b);
    } else {
      const v = kind === 'duration' ? s.targetDurationS : s.targetDistanceM;
      if (v != null) bounds.push([v, v]);
    }
  }
  if (bounds.length === 0) return { warmups, work: workSets.length, range: null, kind };
  const min = Math.min(...bounds.map((b) => b[0]));
  const max = Math.max(...bounds.map((b) => b[1]));
  const format = kind === 'reps' ? String : kind === 'duration' ? formatChrono : (m: number) => km(m, locale);
  // Distances share one unit: "5–10 km", not "5 km–10 km".
  const range = kind === 'distance' && min !== max ? `${formatNumber(min / 1000, locale, 2)}–${km(max, locale)}` : span(min, max, format);
  return { warmups, work: workSets.length, range, kind };
}

/**
 * The target of one set, split so the UI can word it ("8–12 reps · 80 kg"):
 * the set type is never part of it — it has its own label (spec 04.2).
 */
export function targetParts(set: TargetSetLike, measureType: MeasureType, unit: WeightUnit = 'kg', locale: 'fr' | 'en' = 'fr'): TargetParts {
  const kind = leadKind([set], measureType);
  const extras: string[] = [];
  let main: string | null = null;
  if (kind === 'reps') {
    const b = repsBounds(set);
    main = b ? span(b[0], b[1], String) : null;
    if (set.targetWeightKg != null) extras.push(`${formatNumber(kgToUnit(set.targetWeightKg, unit), locale, 2)} ${unit}`);
  } else if (kind === 'distance') {
    main = set.targetDistanceM != null ? km(set.targetDistanceM, locale) : null;
    if (set.targetDurationS != null) extras.push(formatChrono(set.targetDurationS));
  } else {
    main = set.targetDurationS != null ? formatChrono(set.targetDurationS) : null;
  }
  if (set.targetRpe != null) extras.push(`RPE ${formatNumber(set.targetRpe, locale, 1)}`);
  return { main, kind, extras };
}

/** Total number of sets across the exercises of a routine. */
export function countSets(exercises: { sets: unknown[] }[]): number {
  return exercises.reduce((n, e) => n + e.sets.length, 0);
}
