// Body measurement display helpers (spec 07, T-060). Pure, tested in format.test.ts.
// Canonical storage: kg for weight, % for bodyfat, cm for everything else.

import { cmToUnit, formatNumber, kgToUnit, unitToCm, unitToKg, type LengthUnit, type WeightUnit } from '@/domain/calc';
import type { MeasurementKind } from '@/domain/enums';

export type DisplayUnit = 'kg' | 'lb' | '%' | 'cm' | 'in';

export interface DisplayValue {
  value: number;
  unit: DisplayUnit;
  text: string;
}

export interface BodyUnitSettings {
  weightUnit: WeightUnit;
  lengthUnit: LengthUnit;
}

export type AppLocale = 'fr' | 'en';

const DAY_MS = 86_400_000;

/** Trend threshold in canonical units (spec 07, T-060). */
export const TREND_THRESHOLD = 0.1;

export const isWeightKind = (kind: MeasurementKind): boolean => kind === 'weight';
export const isBodyfatKind = (kind: MeasurementKind): boolean => kind === 'bodyfat';

/** Canonical → display value + unit + pre-formatted text. */
export function displayValue(kind: MeasurementKind, canonical: number, settings: BodyUnitSettings, locale: AppLocale = 'fr'): DisplayValue {
  if (kind === 'weight') {
    const value = kgToUnit(canonical, settings.weightUnit);
    return { value, unit: settings.weightUnit, text: `${formatNumber(value, locale, 1)} ${settings.weightUnit}` };
  }
  if (kind === 'bodyfat') {
    return { value: canonical, unit: '%', text: `${formatNumber(canonical, locale, 1)} %` };
  }
  const value = cmToUnit(canonical, settings.lengthUnit);
  return { value, unit: settings.lengthUnit, text: `${formatNumber(value, locale, 1)} ${settings.lengthUnit}` };
}

/**
 * Display text → canonical value. Accepts the French decimal comma.
 * Returns null for empty/invalid/non-positive input (bodyfat must be ≤ 70).
 */
export function parseInput(kind: MeasurementKind, text: string, settings: BodyUnitSettings): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!normalized) return null;
  const raw = Number(normalized);
  if (!Number.isFinite(raw) || raw <= 0) return null;
  if (kind === 'weight') {
    const kg = unitToKg(raw, settings.weightUnit);
    return kg > 0 && kg < 1000 ? kg : null;
  }
  if (kind === 'bodyfat') {
    return raw <= 70 ? raw : null;
  }
  const cm = unitToCm(raw, settings.lengthUnit);
  return cm > 0 && cm < 500 ? cm : null;
}

export type Trend = 'up' | 'down' | 'flat';

/** Last vs previous in canonical units; needs 2+ points, else 'flat'. */
export function trend(list: readonly { value: number }[]): Trend {
  if (list.length < 2) return 'flat';
  const diff = list[list.length - 1]!.value - list[list.length - 2]!.value;
  if (diff > TREND_THRESHOLD) return 'up';
  if (diff < -TREND_THRESHOLD) return 'down';
  return 'flat';
}

/** Last − first of the points within the last 30 days; null with fewer than 2. */
export function delta30(list: readonly { value: number; measuredAt: number }[], now: number = Date.now()): number | null {
  const inWindow = list.filter((p) => p.measuredAt >= now - 30 * DAY_MS);
  if (inWindow.length < 2) return null;
  return inWindow[inWindow.length - 1]!.value - inWindow[0]!.value;
}

/** Glyph for a trend (tiles + weight card delta). */
export function trendGlyph(t: Trend): string {
  return t === 'up' ? '↗' : t === 'down' ? '↘' : '→';
}

/** Goal reached, directional on the period's first value (spec 07.3 §B3). */
export function isGoalReached(first: number | null | undefined, latest: number | null | undefined, goal: number | null | undefined): boolean {
  if (first == null || latest == null || goal == null) return false;
  if (goal < first - TREND_THRESHOLD) return latest <= goal + TREND_THRESHOLD;
  if (goal > first + TREND_THRESHOLD) return latest >= goal - TREND_THRESHOLD;
  return Math.abs(latest - goal) <= TREND_THRESHOLD;
}

/** A step moves toward the goal when it shrinks the gap past the threshold (spec 07.3 §B3). */
export function isTowardGoal(prev: number, next: number, goal: number | null | undefined): boolean {
  if (goal == null) return false;
  if (goal < prev - TREND_THRESHOLD) return next < prev - TREND_THRESHOLD;
  if (goal > prev + TREND_THRESHOLD) return next > prev + TREND_THRESHOLD;
  return false;
}

/**
 * Whether the 30-day delta moves the latest value toward the goal (spec 07 B1, G-041).
 * False when there is no delta, no goal, a flat delta, or the goal is already reached.
 */
export function isMovingTowardGoal(latestValue: number, delta: number | null, goalKg: number | null): boolean {
  if (delta == null || goalKg == null || delta === 0) return false;
  return Math.sign(delta) === Math.sign(goalKg - latestValue);
}
