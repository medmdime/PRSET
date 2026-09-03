// Background import runner (ticket T-071 §5). Not pure (SQLite + notification).
// Chunks of 20 workouts, one transaction per chunk; workouts already present
// (`importedWorkoutExists` on source + startedAt + title) are skipped so a
// re-import never duplicates. Records are recomputed once at the end for
// every exercise touched, the run is stored via `recordImport` (including
// the manual mappings, reused as aliases next time), and a local
// notification fires. The promise is not tied to any screen: leaving the
// progress screen keeps it running.

import { importedWorkoutExists, recordImport } from '@/db/repo/imports';
import { recomputeRecords } from '@/db/repo/records';
import { insertCompletedWorkout } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import type { ImportSource } from '@/domain/enums';
import { notifyNow } from '@/lib/notify-now';

import type { ImportTree } from './convert';

export interface RunImportInput {
  trees: ImportTree[];
  source: ImportSource;
  fileName?: string | null;
  /** Resolved manual mappings, persisted for the next import's first lookup. */
  mappings?: Record<string, string>;
  notify?: { title: string; body: (imported: number) => string };
  onProgress?: (done: number, total: number) => void;
  /** Injected in tests to observe the end-of-import notification. */
  notifyFn?: (title: string, body: string) => Promise<void>;
}

export interface RunImportResult {
  imported: number;
  skipped: number;
  exerciseIds: string[];
}

const CHUNK_SIZE = 20;

export async function runImport(db: AppDb, input: RunImportInput): Promise<RunImportResult> {
  const { trees, source } = input;
  const notify = input.notifyFn ?? notifyNow;
  let imported = 0;
  let skipped = 0;
  const touched = new Set<string>();

  for (let i = 0; i < trees.length; i += CHUNK_SIZE) {
    const chunk = trees.slice(i, i + CHUNK_SIZE);
    db.transaction((tx) => {
      for (const tree of chunk) {
        if (importedWorkoutExists(tx, source, tree.workout.startedAt, tree.workout.title)) {
          skipped++;
          continue;
        }
        // No per-workout record recompute: one pass at the end (ticket §5).
        insertCompletedWorkout(tx, tree, { skipRecompute: true });
        imported++;
        for (const ex of tree.exercises) touched.add(ex.exerciseId);
      }
    });
    input.onProgress?.(Math.min(i + chunk.length, trees.length), trees.length);
    // Yield to the UI between chunks so training stays fluid.
    await new Promise((r) => setTimeout(r, 0));
  }

  const exerciseIds = [...touched];
  if (exerciseIds.length > 0) recomputeRecords(db, exerciseIds);
  const setCount = trees.reduce((n, t) => n + t.exercises.reduce((m, e) => m + e.sets.length, 0), 0);
  recordImport(db, {
    source,
    fileName: input.fileName ?? null,
    workoutCount: imported,
    setCount,
    mappings: input.mappings ?? {},
  });
  if (input.notify) await notify(input.notify.title, input.notify.body(imported));
  return { imported, skipped, exerciseIds };
}
