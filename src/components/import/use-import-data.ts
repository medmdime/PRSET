// Shared import-screen data: the unified exercise index (live custom
// exercises included) plus previously decided mappings for the first-lookup
// reuse (spec 15.3 d, ticket T-071 §3).

import { db } from '@/db/client';
import { listImportMappings } from '@/db/repo/imports';
import type { AppDb } from '@/db/types';
import { useExerciseIndex } from '@/hooks/use-exercise-index';

export function useImportData() {
  const { index, isReady } = useExerciseIndex();
  // Small table, read fresh each render: a mapping decided on the mapping
  // screen (persisted by the runner) is visible immediately afterwards.
  let prior: Record<string, string> = {};
  try {
    prior = listImportMappings(db as unknown as AppDb);
  } catch {
    prior = {};
  }
  return { index, prior, isReady };
}
