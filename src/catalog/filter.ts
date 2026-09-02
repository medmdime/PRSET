import type { ExerciseView } from './types';
import type { Equipment, Muscle } from '@/domain/enums';

export function applyFilters(
  index: ExerciseView[],
  muscles: Set<Muscle>,
  equipment: Set<Equipment>,
): ExerciseView[] {
  return index.filter((e) => {
    if (muscles.size > 0 && !muscles.has(e.primaryMuscle) && !e.secondaryMuscles.some((m) => muscles.has(m))) return false;
    if (equipment.size > 0 && !equipment.has(e.equipment)) return false;
    return true;
  });
}
