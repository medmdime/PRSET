# T-081 · Backup file format + row-LWW merge engine + apply (pure, tested)

- **Status:** done
- **Epic:** E7 Sync
- **Depends on:** T-003
- **Spec:** `docs/ARCHITECTURE.md` §4 (sync quartet, soft delete, derived records) and §5 (file layout + algorithm), `specs/03-seance-logger.md` §3.14 (two devices: newest wins), `specs/14-architecture.md` §14.4 for the reasoning (but row-level LWW, not field-level)
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Three pure, fully tested building blocks: `serializeBackup(db)` produces the JSON snapshot of
everything the user owns; `mergeBackups(local, remote)` combines two snapshots with row-level
last-write-wins so that no data is ever lost and deletions propagate; `applyBackup(db, merged)`
writes the result into SQLite in one transaction and recomputes personal records. No network here.

## Context you need

- `src/db/schema.ts` exports `SYNCED_TABLES` (name → table) and every synced row has
  `createdAt, updatedAt, deletedAt, deviceId`. `personal_records` is **not** synced (derived).
- Settings snapshot: `settingsSnapshot()` from `src/store/settings.ts`.
- Test DB: `createTestDb()` (`src/db/test-db.ts`) runs the real migrations on bun:sqlite.
- Repositories: `recomputeRecords(db, exerciseIds)` from `src/db/repo/records.ts`. Writes here bypass
  repositories on purpose (bulk upsert with raw drizzle) — the ONLY allowed exception, because the
  rows already carry their stamps.
- `deviceId()` from `src/lib/device.ts`, `nativeApplicationVersion` from `expo-application`
  (pass it in as a parameter so the module stays RN-free and testable).

## Implementation plan

1. `src/sync/format.ts`:
   ```ts
   export const BACKUP_SCHEMA_VERSION = 1;
   export interface BackupFile {
     schemaVersion: 1; appVersion: string; deviceId: string; exportedAt: number;
     settings: Settings;
     tables: { [K in SyncedTableName]: Record<string, unknown>[] };   // every row INCLUDING soft-deleted ones
   }
   export function serializeBackup(db: AppDb, meta: { appVersion: string; deviceId: string; settings: Settings; now?: number }): BackupFile
   export function parseBackup(json: string): BackupFile              // zod schema: version check, tables keys, each row has id/updatedAt; throws BackupFormatError
   export function isEmptyBackup(b: BackupFile): boolean              // no non-deleted workouts, routines, measurements
   ```
   Rows are read with `db.select().from(table).all()` (no deleted filter). Column names in the JSON
   are the **TypeScript property names** (camelCase) as returned by drizzle.
2. `src/sync/merge.ts` (pure):
   ```ts
   export interface MergeResult { merged: BackupFile['tables']; changedIds: { [K in SyncedTableName]: string[] }; settings: Settings }
   export function mergeTables(local: BackupFile, remote: BackupFile, opts: { localOnboarded: boolean }): MergeResult
   ```
   Rules: for each table, index by `id`; row exists only remotely → insert (changed); exists on both →
   keep the one with the greater `updatedAt`, **tie → keep local**; a row whose winner has `deletedAt`
   set stays deleted. Settings: `remote.settings` wins only when `!opts.localOnboarded`
   (fresh install restoring), otherwise local settings win — except `lastBackupAt`-like fields which
   are not settings. Never mutate inputs.
3. `src/sync/apply.ts`:
   ```ts
   export function applyMerge(db: AppDb, merged: MergeResult): { touchedExerciseIds: string[] }
   ```
   In one `db.transaction(tx => …)`: for every table in `SYNCED_TABLES` order, `insert(table).values(rows).onConflictDoUpdate({ target: table.id, set: <all columns> })`
   in chunks of 200 rows (SQLite variable limit). Only the rows listed in `changedIds` are written.
   Collect touched exercise ids from changed `workout_exercises` / `workout_sets` (look up the parent
   exercise id) and run `recomputeRecords(db, ids)` after the transaction. Special case: if the
   remote has an `active` workout and local also has one, the older one gets `status: 'completed'`
   with `endedAt = startedAt + 1` before insert so the unique partial index holds (spec 03.14 "l'autre
   est conservée en brouillon" → we keep it as a completed workout titled with a "(brouillon)" suffix).
4. `src/sync/index.ts` re-exports the three modules.
5. Tests (`src/sync/*.test.ts`) with `createTestDb()` and hand-built `BackupFile`s:
   - conflict: same workout id, remote `updatedAt` newer → remote title wins; local newer → local wins; equal → local wins.
   - delete propagation: remote row `deletedAt` newer than local → row deleted locally after apply; local delete newer than a remote edit → stays deleted.
   - new rows on each side are both present after merge; nothing is ever dropped (row count = union).
   - settings: fresh install takes remote settings; onboarded device keeps its own.
   - two active workouts → exactly one `active` after apply.
   - round trip `serializeBackup → JSON.stringify → parseBackup → applyMerge` on an empty DB reproduces all rows (including a soft-deleted one) and records.
   - `parseBackup` rejects a wrong `schemaVersion` and a missing table with `BackupFormatError`.

## Acceptance criteria

- [x] `bun test src/sync` passes with the cases above (≥ 12 tests).
- [x] `serializeBackup` includes soft-deleted rows and excludes `personal_records`.
- [x] `applyMerge` writes in a single transaction (a failing chunk leaves the DB unchanged — test by injecting a row with an invalid `set_type` and asserting the row count is unchanged).
- [x] Merging a backup into itself is a no-op (`changedIds` all empty).
- [x] No React Native import anywhere in `src/sync/{format,merge,apply}.ts`.
- [x] `bun run check` passes.
- [x] Tests added: `src/sync/format.test.ts`, `src/sync/merge.test.ts`, `src/sync/apply.test.ts`.

## Out of scope

- Drive I/O, triggers, UI (T-082). Photo binaries (T-083). Encryption of the backup (not planned: the
  file lives in the user's own private Drive space; note it in `docs` if asked).

## Notes (filled by the implementer)

- Bulk upsert uses one `ON CONFLICT DO UPDATE SET col=excluded.col` statement per 200-row chunk; `set_type`/`status` vocabularies are validated up front so a bad row aborts the whole transaction (rollback tested).
- Self-merge compares the winner against the local row reference, so identical snapshots yield empty `changedIds`; duplicate actives resolve by `startedAt` then `updatedAt`, older demoted to `completed` with `endedAt = startedAt + 1` and a " (brouillon)" title suffix.
- `appVersion`/`deviceId` stay parameters (module RN-free); settings pass through as data. 17 sync tests, `bun run check` fully green.
