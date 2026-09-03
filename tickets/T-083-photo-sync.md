# T-083 · Photo binaries sync (lazy, wifi-first)

- **Status:** done
- **Epic:** E7 Sync
- **Depends on:** T-082, T-061
- **Spec:** `docs/ARCHITECTURE.md` §5 ("Photos: rows sync immediately, binaries follow"), `specs/07-mesures-photos.md` §7.4 (always private), `specs/03-seance-logger.md` §3.10 (up to 3 workout photos)
- **Board:** —
- **Estimate:** M

## Goal

Workout photos and progress photos survive a phone change: each local JPEG is uploaded to
`prset/photos/<id>.jpg` in the Drive app-data folder (only on Wi-Fi unless the user forces it), its
Drive id is stored on the row, and after a restore missing files are downloaded lazily the first time
they are displayed, with a placeholder meanwhile.

## Context you need

- Rows: `workout_photos` and `progress_photos` both have `uri` (local file, `Paths.document/photos/<id>.jpg`)
  and `driveFileId`. Repositories: add `listPhotosMissingDriveId(db)` and `setPhotoDriveId(db, table, id, driveFileId)`,
  `listPhotosMissingLocalFile(db)` to `src/db/repo/measurements.ts` (progress) and `workouts.ts` (workout).
- Drive: reuse the helpers of T-082 (`src/sync/drive.ts`); add `uploadBinary(token, name, bytes, parentFolderId)`,
  `findFolder/createFolder('prset/photos')` under `appDataFolder` (folders are files with
  `mimeType: 'application/vnd.google-apps.folder'` and `parents: ['appDataFolder']`), `downloadBinary(token, fileId) → Uint8Array`.
  Multipart upload with `image/jpeg` content; use `File.bytes()` / `new File(...).write(bytes)` from
  expo-file-system SDK 57 (verify the API), or `File.downloadFileAsync(url, destination, { headers })`
  for downloads if it supports headers.
- Network: `expo-network` `getNetworkStateAsync()` → `type === NetworkStateType.WIFI`.
- Settings: add `photoSyncCellular: boolean` (default false) and `photoSyncPaused: boolean`.
- Photos are compressed at capture time (T-061/T-021 use `quality: 0.8`, max 1600 px) — do not
  re-encode here.

## Implementation plan

1. `src/sync/photos.ts`:
   ```ts
   export async function syncPhotos(reason: SyncReason): Promise<{ uploaded: number; skipped: number }>  // called by engine.sync() after the JSON push; wifi-first
   export async function ensureLocalPhoto(table: 'workout_photos' | 'progress_photos', id: string): Promise<string | null> // returns a local uri, downloading if needed
   ```
   Upload loop: up to 10 files per sync run, sequential, each success → `setPhotoDriveId`. Skip when
   not on Wi-Fi and `!photoSyncCellular`. Errors on one file do not stop the others.
2. `src/components/ui/SyncedImage.tsx`: props `{ table, id, uri, style }` → shows `expo-image` when the
   local file exists, else a veil placeholder with a small cloud icon and calls `ensureLocalPhoto`
   once (in-flight map to avoid duplicates). Used by T-061 gallery/comparator and T-051 workout detail.
3. Restore path: after `applyMerge` (T-081) photo rows exist with `driveFileId` but no local file:
   `listPhotosMissingLocalFile` is what `ensureLocalPhoto` relies on; nothing is downloaded eagerly.
4. Settings (extend the Google card): `Toggle` "Photos via données mobiles" and a line "Photos en
   attente : N" with "Envoyer maintenant".
5. Deletion: when a photo row is soft-deleted locally and has a `driveFileId`, delete the Drive file
   during the next `syncPhotos` (`deleteBackup`-like `DELETE files/{id}`), then clear `driveFileId`.
6. i18n: `sync.photosCellular`, `sync.photosPending` ("Photos en attente : {{count}}"), `sync.photosSendNow`.

## Acceptance criteria

- [ ] On Wi-Fi, after adding a workout photo and syncing, the row has a `driveFileId` and the file appears in the app-data folder under `prset/photos/`.
- [ ] On cellular with the toggle off, nothing is uploaded and the pending counter shows the number.
- [ ] After a restore on a second device, opening the workout detail shows the placeholder then the photo within a few seconds; the local file now exists and is reused on the next open.
- [ ] Deleting a photo locally removes the Drive file on the next sync.
- [x] `bun test src/sync/photos.test.ts` passes with mocked drive/network: wifi gate, max 10 per run, per-file error isolation, delete propagation.
- [x] `bun run check` passes.
- [x] Tests added: `src/sync/photos.test.ts`.

## Out of scope

- Thumbnails / resizing on Drive. Video. Sharing photos in any feed (there is none).

## Notes (filled by the implementer)

- `src/sync/photos.ts` uploads max 10 JPEGs/run to `prset/photos/<id>.jpg` (raw-byte multipart, `File.bytes()`/`write()` verified against SDK 57 types; `downloadFileAsync` headers confirmed but unused), deletes propagate first on any network, everything fail-soft per file; `engine.sync()` calls it after the JSON push.
- `SyncedImage` (veil + `IconCloud` placeholder, shared in-flight map) now backs the progress gallery tile, the comparator, and the workout-detail photos; Drive/device criteria 1–4 are mock-verified only.
- // TODO(visual): on a real device with Drive connected, check the pending counter + "Envoyer maintenant" in the Google card, the placeholder→photo transition after a restore on cellular/Wi-Fi, and that deleted photos actually leave Drive.
