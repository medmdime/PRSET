// Exercise-name mapping for CSV import (ticket T-071 §3). Pure.
// Same normalisation as the search: `autoMap` returns null when ambiguous —
// that is the manual-resolution case. Suggestions come from the unified
// index (`buildIndex(customExercises)` + `searchIndex`, spec 15.3 d).
// Previously decided mappings win as a first lookup: "chaque exercice
// résolu à la main est un alias candidat" (spec 15.3 d).

import { searchIndex } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';
import type { MeasureType } from '@/domain/enums';
import { autoMap } from '@/domain/search';

import type { ImportedExercise } from './types';

export interface AmbiguousName {
  name: string;
  suggestions: ExerciseView[];
}

export interface ProposedMappings {
  /** foreign name → catalogue/custom exercise id, safe to import as-is. */
  auto: Record<string, string>;
  /** foreign names needing a human decision, with up to 3 suggestions each. */
  ambiguous: AmbiguousName[];
}

/**
 * Split foreign names into confident (`auto`) and manual (`ambiguous`).
 * `prior` holds mappings decided on earlier imports (persisted in
 * `imports.mappings`); a prior id that no longer exists falls through to
 * the normal rule instead of pointing at a deleted exercise.
 */
export function proposeMappings(
  foreignNames: string[],
  index: ExerciseView[],
  prior: Record<string, string> = {},
): ProposedMappings {
  const auto: Record<string, string> = {};
  const ambiguous: AmbiguousName[] = [];
  const seen = new Set<string>();
  for (const name of foreignNames) {
    if (seen.has(name)) continue;
    seen.add(name);
    const known = prior[name];
    if (known && index.some((e) => e.id === known)) {
      auto[name] = known;
      continue;
    }
    const hit = autoMap(index, name);
    if (hit) {
      auto[name] = hit.id;
      continue;
    }
    ambiguous.push({ name, suggestions: searchIndex(index, name, { limit: 3 }) });
  }
  return { auto, ambiguous };
}

/**
 * Chips under the suggestion line (screen spec I4): the chosen suggestion is
 * excluded (it is already shown on the suggestion line), at most `limit`
 * (2) shown.
 */
export function visibleChips<T extends { id: string }>(suggestions: T[], chosenId: string | null, limit = 2): T[] {
  return suggestions.filter((s) => s.id !== chosenId).slice(0, limit);
}

/**
 * Guess the measure type for "Créer comme exercice perso" (screen spec I4):
 * reps only → `reps`, a duration → `duration`, a distance → `cardio`,
 * anything loaded → `weight_reps`.
 */
export function guessMeasureType(exercise: ImportedExercise): MeasureType {
  if (exercise.sets.some((s) => s.distanceM != null)) return 'cardio';
  if (exercise.sets.some((s) => s.durationS != null)) return 'duration';
  if (exercise.sets.every((s) => s.weightKg == null)) return 'reps';
  return 'weight_reps';
}
