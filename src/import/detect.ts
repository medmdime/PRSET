// CSV layout detection: Hevy vs Strong (ticket T-071 §2). Pure.
// Header-name based, case-insensitive: Hevy exports carry `exercise_title`,
// Strong exports carry `Exercise Name`. Anything else → null (the screen
// shows `import.errorTitle`, no crash).

import Papa from 'papaparse';

import type { ImportSource } from '@/domain/enums';

export function normalizeHeader(header: string): string {
  return header.trim().toLowerCase();
}

/** Identify the layout from already-split header names. */
export function detectSource(headers: string[]): ImportSource | null {
  const set = new Set(headers.map(normalizeHeader));
  // PRSET's own export reuses Hevy's columns, so it parses as Hevy.
  if (set.has('exercise_title')) return 'hevy';
  if (set.has('exercise name')) return 'strong';
  return null;
}

/** Identify the layout from raw CSV text (first row only). */
export function detectSourceFromText(csvText: string): ImportSource | null {
  const parsed = Papa.parse<string[]>(csvText, { preview: 1, skipEmptyLines: true, delimiter: '' });
  const first = parsed.data[0];
  if (!first) return null;
  return detectSource(first);
}
