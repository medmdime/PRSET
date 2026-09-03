// Backup file format (docs/ARCHITECTURE.md §5) — pure, RN-free.
// serializeBackup snapshots every synced row (camelCase property names as
// returned by drizzle, INCLUDING soft-deleted ones); parseBackup validates.

import { z } from 'zod';

import { SYNCED_TABLES, type SyncedTableName } from '@/db/schema';
import type { AppDb } from '@/db/types';
import type { Settings } from '@/store/settings';

/** Version of the backup JSON layout. Bump when the layout changes. */
export const BACKUP_SCHEMA_VERSION = 1 as const;

/** Full snapshot of everything the user owns (docs/ARCHITECTURE.md §5). */
export interface BackupFile {
  schemaVersion: 1;
  appVersion: string;
  deviceId: string;
  exportedAt: number;
  settings: Settings;
  tables: { [K in SyncedTableName]: Record<string, unknown>[] };
}

/** Thrown by parseBackup when the JSON is not a valid backup. */
export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFormatError';
  }
}

export const SYNCED_TABLE_NAMES = Object.keys(SYNCED_TABLES) as SyncedTableName[];

/** Snapshot every synced table, row by row, with no deleted filter. */
export function serializeBackup(
  db: AppDb,
  meta: { appVersion: string; deviceId: string; settings: Settings; now?: number },
): BackupFile {
  const tables = {} as BackupFile['tables'];
  for (const name of SYNCED_TABLE_NAMES) {
    const table = SYNCED_TABLES[name];
    tables[name] = db
      .select()
      .from(table as never)
      .all() as unknown as Record<string, unknown>[];
  }
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: meta.appVersion,
    deviceId: meta.deviceId,
    exportedAt: meta.now ?? Date.now(),
    settings: meta.settings,
    tables,
  };
}

// Every row carries at least the sync identity (id + updatedAt); all other
// columns pass through untouched (catchall keeps unknown keys).
const backupRowSchema = z.object({ id: z.string(), updatedAt: z.number() }).catchall(z.unknown());
const backupRowsSchema = z.array(backupRowSchema);

const backupTablesShape: Record<SyncedTableName, typeof backupRowsSchema> = Object.fromEntries(
  SYNCED_TABLE_NAMES.map((name) => [name, backupRowsSchema]),
) as Record<SyncedTableName, typeof backupRowsSchema>;

const backupSchema = z.object({
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  appVersion: z.string(),
  deviceId: z.string(),
  exportedAt: z.number(),
  settings: z.custom<Settings>(
    (v): v is Settings => typeof v === 'object' && v !== null,
    'settings must be an object',
  ),
  tables: z.object(backupTablesShape),
});

/** Parse and validate a backup JSON string. Throws BackupFormatError. */
export function parseBackup(json: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BackupFormatError('backup is not valid JSON');
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new BackupFormatError(`invalid backup file: ${details}`);
  }
  return parsed.data as BackupFile;
}

/** True when the backup holds no live user content (fresh/empty device). */
export function isEmptyBackup(b: BackupFile): boolean {
  const hasLive = (rows: Record<string, unknown>[]): boolean =>
    rows.some((r) => (r as { deletedAt?: unknown }).deletedAt == null);
  return (
    !hasLive(b.tables.workouts) &&
    !hasLive(b.tables.routines) &&
    !hasLive(b.tables.body_measurements)
  );
}
