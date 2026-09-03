// applyMerge writes a MergeResult into SQLite in ONE transaction, then
// recomputes personal records (docs/ARCHITECTURE.md §5). Bulk upserts bypass
// the repositories on purpose: rows already carry their stamps — the only
// allowed exception (ticket T-081). Pure SQLite, no network, no RN imports.

import { eq, getTableColumns, sql } from 'drizzle-orm';

import { recomputeRecords } from '@/db/repo/records';
import { SET_TYPES, WORKOUT_STATUSES } from '@/domain/enums';
import { SYNCED_TABLES, workoutExercises, type SyncedTableName } from '@/db/schema';
import type { AppDb } from '@/db/types';

import { SYNCED_TABLE_NAMES } from './format';
import type { MergeResult } from './merge';

/** Thrown when a merged row cannot be written (rolls the transaction back). */
export class BackupApplyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupApplyError';
  }
}

/** SQLite variable limit: stay well under 999 parameters per statement. */
export const APPLY_CHUNK_SIZE = 200;

/** Suffix for the older workout when two devices each hold an active one (spec 03.14). */
export const DRAFT_SUFFIX = ' (brouillon)';

type SyncRow = Record<string, unknown>;

const rowId = (r: SyncRow): string => r['id'] as string;
const rowNumber = (r: SyncRow, key: string): number =>
  typeof r[key] === 'number' ? (r[key] as number) : 0;

function chunkRows(rows: SyncRow[], size: number): SyncRow[][] {
  const out: SyncRow[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

/**
 * Guard the closed vocabularies before writing: SQLite stores set_type/status
 * as plain text, so an invalid value would otherwise land silently and poison
 * the logger. Throwing here aborts the whole transaction (nothing is written).
 */
function assertValidRow(table: SyncedTableName, row: SyncRow): void {
  if (table === 'workout_sets' || table === 'routine_sets') {
    const setType = row['setType'];
    if (typeof setType !== 'string' || !(SET_TYPES as readonly string[]).includes(setType)) {
      throw new BackupApplyError(`invalid set_type ${String(setType)} for row ${rowId(row)}`);
    }
  }
  if (table === 'workouts') {
    const status = row['status'];
    if (typeof status !== 'string' || !(WORKOUT_STATUSES as readonly string[]).includes(status)) {
      throw new BackupApplyError(`invalid workout status ${String(status)} for row ${rowId(row)}`);
    }
  }
}

/**
 * Two devices, one active workout each (spec 03.14 "la plus récente gagne,
 * l'autre est conservée en brouillon"): keep the newest (startedAt, then
 * updatedAt), demote the older ones to completed so the unique partial index
 * on active workouts holds. Returns copies, never mutates the input rows.
 */
function resolveSingleActive(workoutRows: SyncRow[]): { rows: SyncRow[]; demotedIds: string[] } {
  const actives = workoutRows.filter((w) => w['status'] === 'active' && w['deletedAt'] == null);
  if (actives.length <= 1) return { rows: workoutRows, demotedIds: [] };
  const ranked = [...actives].sort((a, b) => {
    const byStart = rowNumber(b, 'startedAt') - rowNumber(a, 'startedAt');
    return byStart !== 0 ? byStart : rowNumber(b, 'updatedAt') - rowNumber(a, 'updatedAt');
  });
  const keep = ranked[0];
  const keepId = keep !== undefined ? rowId(keep) : '';
  const demotedIds: string[] = [];
  const rows = workoutRows.map((w) => {
    if (w['status'] !== 'active' || w['deletedAt'] != null || rowId(w) === keepId) return w;
    demotedIds.push(rowId(w));
    const startedAt = rowNumber(w, 'startedAt');
    const title = typeof w['title'] === 'string' ? w['title'] : '';
    return {
      ...w,
      status: 'completed',
      endedAt: startedAt + 1,
      title: title.endsWith(DRAFT_SUFFIX) ? title : `${title}${DRAFT_SUFFIX}`,
    };
  });
  return { rows, demotedIds };
}

/**
 * Write the merged rows into SQLite in a single transaction and recompute the
 * derived personal records for every touched exercise. Only rows listed in
 * `changedIds` are written (plus demoted duplicate actives).
 */
export function applyMerge(db: AppDb, merged: MergeResult): { touchedExerciseIds: string[] } {
  const resolved = resolveSingleActive((merged.merged.workouts ?? []) as SyncRow[]);
  const demoted = new Set(resolved.demotedIds);

  db.transaction((tx) => {
    for (const name of SYNCED_TABLE_NAMES) {
      const wanted = new Set(merged.changedIds[name] ?? []);
      if (name === 'workouts') {
        for (const id of demoted) wanted.add(id);
      }
      if (wanted.size === 0) continue;
      const source = name === 'workouts' ? resolved.rows : ((merged.merged[name] ?? []) as SyncRow[]);
      const rows = source.filter((r) => wanted.has(rowId(r)));
      for (const row of rows) assertValidRow(name, row);
      for (const batch of chunkRows(rows, APPLY_CHUNK_SIZE)) {
        if (batch.length === 0) continue;
        const table = SYNCED_TABLES[name];
        // ON CONFLICT DO UPDATE SET <every column> = excluded.<column>:
        // one statement per 200-row chunk, identity column excluded.
        const columns = getTableColumns(table);
        const setClause: Record<string, unknown> = {};
        for (const [prop, column] of Object.entries(columns)) {
          if (prop === 'id') continue;
          setClause[prop] = sql.raw(`excluded.${JSON.stringify(column.name)}`);
        }
        tx.insert(table as never)
          .values(batch as never)
          .onConflictDoUpdate({ target: (table as { id: unknown }).id as never, set: setClause as never })
          .run();
      }
    }
  });

  // Touched exercises: changed workout_exercises carry their exercise id;
  // changed workout_sets resolve it through their parent workout_exercise.
  const touched = new Set<string>();
  for (const r of ((merged.merged.workout_exercises ?? []) as SyncRow[])) {
    if (!(merged.changedIds.workout_exercises ?? []).includes(rowId(r))) continue;
    if (typeof r['exerciseId'] === 'string') touched.add(r['exerciseId'] as string);
  }
  const exerciseOfWorkoutExercise = new Map<string, string>();
  for (const r of ((merged.merged.workout_exercises ?? []) as SyncRow[])) {
    if (typeof r['exerciseId'] === 'string') exerciseOfWorkoutExercise.set(rowId(r), r['exerciseId'] as string);
  }
  for (const r of ((merged.merged.workout_sets ?? []) as SyncRow[])) {
    if (!(merged.changedIds.workout_sets ?? []).includes(rowId(r))) continue;
    const parentId = r['workoutExerciseId'];
    if (typeof parentId !== 'string') continue;
    const fromMerged = exerciseOfWorkoutExercise.get(parentId);
    if (fromMerged !== undefined) {
      touched.add(fromMerged);
    } else {
      const found = db
        .select()
        .from(workoutExercises)
        .where(eq(workoutExercises.id, parentId))
        .all();
      const first = found[0];
      if (first !== undefined) touched.add(first.exerciseId);
    }
  }

  const touchedExerciseIds = [...touched];
  if (touchedExerciseIds.length > 0) recomputeRecords(db, touchedExerciseIds);
  return { touchedExerciseIds };
}
