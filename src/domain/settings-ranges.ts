// Settings value ranges (spec 09 › Séance / Barre & plaques). Pure.
// Rest default: 0:30 → 5:00 in 15 s steps. Bar "Autre": 5–50 kg.
// Increments: 1 / 1.25 / 2.5 / 5 (same numbers in kg or lb).

import type { WeightIncrement } from '@/store/settings';

export const REST_MIN_S = 30;
export const REST_MAX_S = 300;
export const REST_STEP_S = 15;

export const BAR_MIN_KG = 5;
export const BAR_MAX_KG = 50;

export const VALID_INCREMENTS: WeightIncrement[] = [1, 1.25, 2.5, 5];

/** Clamp a rest duration to 30–300 s and snap it to a 15 s step (spec 09). */
export function clampRest(seconds: number): number {
  if (!Number.isFinite(seconds)) return REST_MIN_S;
  const clamped = Math.min(REST_MAX_S, Math.max(REST_MIN_S, seconds));
  return Math.round(clamped / REST_STEP_S) * REST_STEP_S;
}

/** True when the value is one of the 4 allowed increments (spec 09). */
export function isValidIncrement(value: number): value is WeightIncrement {
  return (VALID_INCREMENTS as number[]).includes(value);
}

/** Bar "Autre" accepts 5–50 kg (spec 09). */
export function isValidBar(kg: number): boolean {
  return Number.isFinite(kg) && kg >= BAR_MIN_KG && kg <= BAR_MAX_KG;
}

/** "2:00" for a rest duration in seconds (settings rows, timer sheet). */
export function formatRest(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
