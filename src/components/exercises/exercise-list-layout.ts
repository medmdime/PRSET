// Layout maths for the exercises tab FlatList (spec 05 §Library tab).
// Pure module (no React Native imports) so `bun test` can cover it.
// Offsets include the list gap so `getItemLayout` and sticky section
// headers stay exact.

import { space } from '@/theme/tokens';

export const EXERCISE_ROW_H = 64;
export const EXERCISE_HEADER_H = 24;

/** Gap between list children (the FlatList content container `gap`). */
export const EXERCISE_LIST_GAP = space.xs;

export interface ExerciseLayoutItem {
  length: number;
  offset: number;
  index: number;
}

/** Build `getItemLayout` entries in one running-offset pass. */
export function buildExerciseListLayout(
  types: readonly ('header' | 'row')[],
  gap: number = EXERCISE_LIST_GAP,
): ExerciseLayoutItem[] {
  const out: ExerciseLayoutItem[] = [];
  let offset = 0;
  for (let i = 0; i < types.length; i++) {
    const length = types[i] === 'header' ? EXERCISE_HEADER_H : EXERCISE_ROW_H;
    out.push({ length, offset, index: i });
    offset += length + gap;
  }
  return out;
}
