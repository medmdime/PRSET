// Starts a background CSV import and mirrors progress into the import
// store. The returned promise is intentionally NOT awaited by screens: the
// import keeps running when the user leaves for the logger (ticket T-071
// §6, progress screen). Failures land in the store, never unhandled.

import { db } from '@/db/client';
import type { AppDb } from '@/db/types';
import { importedWorkoutExists } from '@/db/repo/imports';
import { runImport } from '@/import/runner';
import type { ImportTree } from '@/import/convert';
import type { ImportSource } from '@/domain/enums';
import { useImportStore } from '@/store/import';

export function startImport(input: {
  trees: ImportTree[];
  source: ImportSource;
  fileName: string | null;
  mappings: Record<string, string>;
  notifyTitle: string;
  notifyBody: (imported: number) => string;
}): void {
  const store = useImportStore.getState();
  store.beginImport(input.trees.length);
  void runImport(db as unknown as AppDb, {
    trees: input.trees,
    source: input.source,
    fileName: input.fileName,
    mappings: input.mappings,
    notify: { title: input.notifyTitle, body: input.notifyBody },
    onProgress: (done, total) => useImportStore.getState().setProgress(done, total),
  })
    .then((res) => useImportStore.getState().setDone(res.imported, res.skipped))
    .catch((e: unknown) => useImportStore.getState().setError(e instanceof Error ? e.message : 'import'));
}

/** How many parsed trees are already in the database (dedupe preview). */
export function countDuplicates(source: ImportSource, trees: { workout: { startedAt: number; title: string } }[]): number {
  try {
    return trees.filter((t) => importedWorkoutExists(db as unknown as AppDb, source, t.workout.startedAt, t.workout.title)).length;
  } catch {
    return 0;
  }
}
