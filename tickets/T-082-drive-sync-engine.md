# T-082 · Drive client (appDataFolder, etag) + triggers + status + restore on fresh install

- **Status:** done
- **Epic:** E7 Sync
- **Depends on:** T-080, T-081
- **Spec:** `docs/ARCHITECTURE.md` §5 (file layout, algorithm, triggers), `specs/01-onboarding-auth.md` §0.1 (splash checks a "session" → now: nothing; restore is explicit), `specs/09-reglages.md` › Compte (adapted)
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Once Google is connected, the app keeps `prset/backup.json` in the user's Drive app-data folder up
to date without the user thinking about it: on foreground (if ≥ 10 min since the last sync), 30 s
after a workout is saved, and on "Sauvegarder maintenant". A brand-new phone can restore everything
from the onboarding ("J'ai déjà une sauvegarde"). Réglages shows the last backup time and any error.
The UI is never blocked; offline is silent.

## Context you need

- Token: `getAccessToken()` from T-080 (`src/sync/google.ts`). Format/merge/apply from T-081.
- Google Drive REST v3 with the app-data space (all requests `Authorization: Bearer <token>`):
  - find: `GET https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=name%3D'backup.json'&fields=files(id,modifiedTime,md5Checksum,size)`
  - download: `GET https://www.googleapis.com/drive/v3/files/{id}?alt=media` → body JSON; the response
    `ETag` header is the version.
  - create: `POST https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart` with a
    multipart/related body: part 1 `application/json; charset=UTF-8` metadata `{ name: 'backup.json', parents: ['appDataFolder'] }`,
    part 2 `application/json` the file content.
  - update: `PATCH https://www.googleapis.com/upload/drive/v3/files/{id}?uploadType=media` with
    header `If-Match: <etag>`; a `412 Precondition Failed` means someone else wrote → pull again.
  - delete: `DELETE https://www.googleapis.com/drive/v3/files/{id}`.
  Use global `fetch`. Build the multipart body as a string with a fixed boundary.
- Settings fields to add: `lastSyncAt: number | null`, `lastSyncError: string | null`,
  `driveBackupFileId: string | null`, `driveBackupEtag: string | null`, `syncEnabled: boolean` (default true).
- Network state: `expo-network` `getNetworkStateAsync()` — install with `bunx expo install expo-network`.
- `AppState` from react-native for the foreground trigger; `finishWorkout` in
  `src/db/repo/workouts.ts` is the save hook — do not modify the repository: subscribe from the
  active-workout store (T-010) or call `scheduleSync('workout-saved')` from the summary screen's save
  handler (T-021). If T-021 is not done, export the function and add a `// TODO(T-021)` note.

## Implementation plan

1. `src/sync/drive.ts` (RN-free, injectable `fetch` for tests):
   ```ts
   export interface DriveFileRef { id: string; modifiedTime: string; etag?: string }
   export async function findBackupFile(token): Promise<DriveFileRef | null>
   export async function downloadBackup(token, fileId): Promise<{ json: string; etag: string | null }>
   export async function uploadBackup(token, json, ref: DriveFileRef | null): Promise<DriveFileRef>   // create or update with If-Match; throws DriveConflictError on 412, DriveAuthError on 401/403, DriveError otherwise
   export async function deleteBackup(token, fileId): Promise<void>
   ```
2. `src/sync/engine.ts`:
   ```ts
   export type SyncReason = 'foreground' | 'workout-saved' | 'manual' | 'restore';
   export async function sync(reason: SyncReason): Promise<SyncOutcome>   // 'skipped-offline' | 'skipped-not-connected' | 'ok' | 'error'
   export function scheduleSync(reason: SyncReason, delayMs?: number): void // debounced, single timer
   export async function restoreFromDrive(): Promise<'restored' | 'nothing'>  // used by onboarding
   export async function deleteDriveBackup(): Promise<void>
   ```
   `sync()` = mutex (ignore if running) → if `!syncEnabled` or no Google user → skip → if offline → skip
   → token → `findBackupFile` → if found and (`modifiedTime` newer than `lastSyncAt` or reason
   `restore`) download + `parseBackup` → `serializeBackup(db, …)` → `mergeTables(local, remote, { localOnboarded: settings.onboardingDone })`
   → `applyMerge` → serialize again → `uploadBackup` (retry once after a fresh pull on 412) → write
   `lastSyncAt`, `driveBackupFileId/Etag`, clear `lastSyncError`. Any error → `lastSyncError = code`,
   never throw to the UI. Log with a tiny `src/lib/log.ts` (console in dev only).
3. Triggers in `src/sync/triggers.ts` mounted once from `src/app/_layout.tsx` (`useSyncTriggers()`):
   `AppState` → 'active' and `Date.now() - lastSyncAt > 10 min` → `scheduleSync('foreground', 2000)`;
   export `notifyWorkoutSaved()` → `scheduleSync('workout-saved', 30_000)`.
4. Restore on fresh install: T-070's backup step with `restore=1` calls `signIn()` then
   `restoreFromDrive()`; on `'restored'` set `onboardingDone: true` (settings came from the backup),
   toast "Sauvegarde restaurée : N séances", `router.replace('/(tabs)/workout')`; on `'nothing'` toast
   "Aucune sauvegarde trouvée sur ce compte" and continue onboarding.
5. Settings UI (extend T-080's `GoogleAccountCard`): "Dernière sauvegarde : il y a 3 min" (`date-fns`
   `formatDistanceToNow` with `fr` locale), error line in `fail` tone with the mapped message, buttons
   "Sauvegarder maintenant" (→ `sync('manual')`, spinner), "Restaurer depuis Drive" (→ `ConfirmDialog`
   then `sync('restore')`), "Supprimer la sauvegarde Drive" (→ `ConfirmDialog` destructive → `deleteDriveBackup()`),
   `Toggle` "Sauvegarde automatique" (`syncEnabled`).
6. i18n: `sync.now`, `sync.restore`, `sync.restoreConfirm`, `sync.deleteBackup`, `sync.deleteConfirm`,
   `sync.auto`, `sync.lastAt` ("Dernière sauvegarde : {{when}}"), `sync.never`, `sync.restored`
   ("Sauvegarde restaurée : {{count}} séances"), `sync.nothingFound`, `sync.error.auth`, `sync.error.network`,
   `sync.error.conflict`, `sync.error.format`, `sync.error.unknown`.

## Acceptance criteria

- [x] `bun test src/sync/drive.test.ts` passes with a mocked `fetch`: find (found / not found), download returns the etag, upload creates (POST multipart with `parents: ['appDataFolder']`) when no file and updates (PATCH with `If-Match`) when a ref exists, 412 → `DriveConflictError`, 401 → `DriveAuthError`.
- [x] `bun test src/sync/engine.test.ts` passes with mocked drive + `createTestDb`: first sync uploads; a remote backup with a newer workout is merged locally; a 412 on upload triggers one re-pull and succeeds; offline → `'skipped-offline'` and no fetch call; a running sync is not re-entered.
- [ ] Manual: connect Google, tap "Sauvegarder maintenant" → `lastSyncAt` set and the file exists (visible via `findBackupFile` in a debug log). Uninstall/reinstall (or a second simulator), onboarding "J'ai déjà une sauvegarde" → workouts, routines, measurements and settings are back.
- [ ] Saving a workout with the app online results in a sync within ~30 s; background/foreground after 10 min triggers one sync.
- [ ] Airplane mode: no error toast, `lastSyncError` stays null, UI never waits.
- [x] `bun run check` passes.
- [x] Tests added: `src/sync/drive.test.ts`, `src/sync/engine.test.ts`.

## Out of scope

- Photo binaries (T-083). Encryption. Multi-file / incremental backups (V2). Google Sign-In itself (T-080).

## Notes (filled by the implementer)

- Engine is bun-safe via injected deps (`__setSyncDeps`); native modules (expo-network, google, db client) only load through dynamic import. `syncEnabled=false` gates only background triggers — manual/restore always run (screen spec 08 §S1 overrides the plan's blanket skip).
- No `/settings/backup` route was created (out of scope): the Réglages backup row now shows Connecté/Désactivée/Erreur and opens the Profil tab where the extended `GoogleAccountCard` lives.
// TODO(visual): criteria 3–5 need a device + Google account — real Drive round-trip, 30 s post-save and 10 min foreground delays, airplane-mode silence.
// TODO(visual): check the connected card layout (last-backup line, error row, 4 buttons + auto toggle) on a 390 pt viewport.
