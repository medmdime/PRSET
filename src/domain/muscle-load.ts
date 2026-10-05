import type { Muscle } from '@/domain/enums';

/** What one exercise of a workout brings to the muscle map: its muscles and its working sets. */
export interface MuscleLoadItem {
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  /** Completed working sets of the exercise. */
  sets: number;
}

/** A secondary muscle takes half of what the primary one takes from a set. */
export const SECONDARY_SHARE = 0.5;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

/**
 * Heat level of a muscle from its share of the highest load: 0 = not worked,
 * 4 = the most worked (spec 05.2a heatmap, 06.3(5)).
 */
export function heatLevel(count: number, max: number): HeatLevel {
  if (count <= 0 || max <= 0) return 0;
  if (count >= max) return 4;
  return Math.ceil((count / max) * 4) as HeatLevel;
}

/**
 * Load per muscle for a workout (spec 03 §3.10b "Muscles travaillés"): every
 * set counts 1 for the primary muscle of its exercise and `SECONDARY_SHARE`
 * for each secondary one.
 */
export function muscleLoads(items: MuscleLoadItem[]): Partial<Record<Muscle, number>> {
  const loads: Partial<Record<Muscle, number>> = {};
  for (const item of items) {
    if (item.sets <= 0) continue;
    loads[item.primaryMuscle] = (loads[item.primaryMuscle] ?? 0) + item.sets;
    for (const m of item.secondaryMuscles) {
      if (m === item.primaryMuscle) continue;
      loads[m] = (loads[m] ?? 0) + item.sets * SECONDARY_SHARE;
    }
  }
  return loads;
}

/** Heat level per muscle for a workout: the most loaded muscle is at 4, the others by their share of it. */
export function muscleHeat(items: MuscleLoadItem[]): Partial<Record<Muscle, HeatLevel>> {
  const loads = muscleLoads(items);
  const max = Math.max(0, ...Object.values(loads));
  const heat: Partial<Record<Muscle, HeatLevel>> = {};
  for (const [muscle, load] of Object.entries(loads)) {
    const level = heatLevel(load, max);
    if (level > 0) heat[muscle as Muscle] = level;
  }
  return heat;
}
