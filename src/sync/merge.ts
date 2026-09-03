// Row-level last-write-wins merge (docs/ARCHITECTURE.md §5, spec 03.14) — pure.
// No data is ever lost: the union of both sides survives; deletions propagate
// like any other field because the winner keeps its deletedAt stamp.

import type { SyncedTableName } from '@/db/schema';
import type { Settings } from '@/store/settings';

import { SYNCED_TABLE_NAMES, type BackupFile } from './format';

export interface MergeResult {
  merged: BackupFile['tables'];
  changedIds: { [K in SyncedTableName]: string[] };
  settings: Settings;
}

type SyncRow = Record<string, unknown>;

const rowId = (r: SyncRow): string => r['id'] as string;
const rowUpdatedAt = (r: SyncRow): number =>
  typeof r['updatedAt'] === 'number' ? (r['updatedAt'] as number) : 0;

/** Greater updatedAt wins; tie keeps local. Returns one of the two inputs. */
function pickWinner(localRow: SyncRow, remoteRow: SyncRow): SyncRow {
  return rowUpdatedAt(remoteRow) > rowUpdatedAt(localRow) ? remoteRow : localRow;
}

/**
 * Combine two snapshots with row-level last-write-wins (specs/03-seance-logger.md §3.14).
 * `changedIds` lists the rows that differ from local (i.e. what applyMerge must
 * write). Remote settings win only on a fresh install restoring (!localOnboarded).
 * Never mutates its inputs.
 */
export function mergeTables(
  local: BackupFile,
  remote: BackupFile,
  opts: { localOnboarded: boolean },
): MergeResult {
  const merged = {} as MergeResult['merged'];
  const changedIds = {} as MergeResult['changedIds'];

  for (const name of SYNCED_TABLE_NAMES) {
    const localRows = local.tables[name] as SyncRow[];
    const remoteRows = remote.tables[name] as SyncRow[];
    const localById = new Map<string, SyncRow>();
    for (const r of localRows) localById.set(rowId(r), r);
    const remoteById = new Map<string, SyncRow>();
    for (const r of remoteRows) remoteById.set(rowId(r), r);

    const out: SyncRow[] = [];
    const changed: string[] = [];

    for (const lr of localRows) {
      const rr = remoteById.get(rowId(lr));
      if (rr === undefined) {
        out.push({ ...lr });
      } else {
        const winner = pickWinner(lr, rr);
        out.push({ ...winner });
        if (winner !== lr) changed.push(rowId(lr));
      }
    }
    for (const rr of remoteRows) {
      if (!localById.has(rowId(rr))) {
        out.push({ ...rr });
        changed.push(rowId(rr));
      }
    }

    merged[name] = out;
    changedIds[name] = changed;
  }

  return {
    merged,
    changedIds,
    settings: { ...(opts.localOnboarded ? local.settings : remote.settings) },
  };
}
