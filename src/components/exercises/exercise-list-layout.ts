// Sizes of the exercises list (spec 05 §Library tab). Pure module (no React
// Native imports) so `bun test` can cover it.
//
// The list is a FlashList: cells are positioned by the list itself, so a
// content `gap` does nothing there. Each cell carries its own trailing gap
// instead, which keeps every cell of a type the same height (64 + 4, 24 + 4)
// and lets the list recycle without re-measuring.

import { space } from '@/theme/tokens';

export const EXERCISE_ROW_H = 64;
export const EXERCISE_HEADER_H = 24;

/** Space under every list cell (row or letter header). */
export const EXERCISE_LIST_GAP = space.xs;

/** Full height of a cell, trailing gap included. */
export function exerciseCellHeight(type: 'header' | 'row', gap: number = EXERCISE_LIST_GAP): number {
  return (type === 'header' ? EXERCISE_HEADER_H : EXERCISE_ROW_H) + gap;
}
