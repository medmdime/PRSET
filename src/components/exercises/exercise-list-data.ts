// Ordering and sectioning of the exercises list (spec 05 §Library tab).
// Pure module (no React Native imports) so `bun test` can cover it.

import type { ExerciseView } from '@/catalog/types';

export type ExerciseListItem =
  | { type: 'header'; key: string; letter: string }
  | { type: 'row'; key: string; view: ExerciseView };

/** Accent-free lowercase name: "Écarté" sorts and sections with "E". */
export function exerciseSortKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Section letter of a name: its first letter without accent, `#` for digits and symbols. */
export function sectionLetter(name: string): string {
  const first = exerciseSortKey(name).charAt(0);
  const upper = first.toUpperCase();
  // A letter is a character that has a case; digits and symbols have none.
  return first !== '' && upper !== first.toLowerCase() ? upper : '#';
}

const alphaCache = new WeakMap<readonly ExerciseView[], ExerciseView[]>();

/**
 * A→Z order. Each key is computed once and compared as a plain string:
 * `localeCompare` with a locale costs milliseconds per call on Hermes, which
 * made every open of the list sort for a noticeable time. The result is kept
 * per index, so filters and re-renders reuse it.
 */
export function sortAlpha(index: readonly ExerciseView[]): ExerciseView[] {
  const cached = alphaCache.get(index);
  if (cached) return cached;
  const keyed = index.map((view, position) => ({ view, key: exerciseSortKey(view.name), position }));
  keyed.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.position - b.position));
  const sorted = keyed.map((k) => k.view);
  alphaCache.set(index, sorted);
  return sorted;
}

/** Highest score first; equal scores keep the order they came in (A→Z). */
export function sortByUsage(views: readonly ExerciseView[], score: Record<string, number>): ExerciseView[] {
  return views
    .map((view, position) => ({ view, position, score: score[view.id] ?? 0 }))
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .map((k) => k.view);
}

/**
 * Flat list data. With `sectioned`, a letter header precedes each run of
 * names sharing a first letter (the views must already be in A→Z order).
 */
export function buildExerciseListItems(views: readonly ExerciseView[], sectioned: boolean): ExerciseListItem[] {
  const out: ExerciseListItem[] = [];
  const seen = new Set<string>();
  let current: string | null = null;
  for (const view of views) {
    if (sectioned) {
      const letter = sectionLetter(view.name);
      if (letter !== current) {
        current = letter;
        // A letter can come back after another one only with exotic names; keep keys unique anyway.
        const key = seen.has(letter) ? `h:${letter}:${out.length}` : `h:${letter}`;
        seen.add(letter);
        out.push({ type: 'header', key, letter });
      }
    }
    out.push({ type: 'row', key: view.id, view });
  }
  return out;
}
