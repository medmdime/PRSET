# G-048 · Google backup card and backup page to spec (intro block, Google button, restore entry, rows, totals, double confirm, Wi-Fi toggle, feedback, error keys, offline banner)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/08-settings.md` lines 85-132, `docs/screens/09-support-import-backup.md` lines 250-300
- **Estimate:** S

## Goal

Make the backup page match the spec in both states. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/settings/GoogleAccountCard.tsx`, `src/app/settings/backup.tsx`, new `src/components/ui/OfflineBanner.tsx` (NetInfo, `common.offlineBanner`), `src/components/settings/{Section,Row}.tsx`, `src/components/ui/GoogleMark.tsx`, `src/sync/engine.ts` (`SyncErrorCode`), `src/db/repo/workouts.ts` (count), i18n `settings.pages.backup.*`, `onboarding.haveAccount`, `errors.driveAuth/offline/backupCorrupt/driveQuota/unknown`, `sync.restoreConfirm` (merge wording).

## Implementation plan

1. Disconnected state: `introTitle` (hSm) + `introBody` (bodySm t2) + `nothingElse` (caption t3); connect button `settings.pages.backup.connect` lg with `GoogleMark` leading; below the card a ghost md `onboarding.haveAccount` that pushes `/settings/backup/restore` (route from G-003).
2. Connected state: `totals` caption line (workouts · size · photos); actions as 56-pt `Row`s inside a `Section` (Sauvegarder maintenant with spinner in the right slot while busy · Restaurer depuis Drive · Déconnecter Google `settings.pages.backup.disconnect` · Supprimer la sauvegarde Drive in `fail`); the Wi-Fi toggle is `photosWifi` bound to `!photoSyncCellular`.
3. Delete Drive backup: two ConfirmDialogs (`deleteDrive` + `deleteDriveBody`, then `deleteDriveConfirm2`).
4. Manual sync feedback: `ok` → toast `settings.pages.backup.done`; network error → toast `common.offlineBanner`.
5. Error reasons map `SyncErrorCode` → `errors.driveAuth` / `errors.offline` / `errors.backupCorrupt` / `errors.driveQuota` / `errors.unknown` (add missing keys FR+EN).
6. `sync.restoreConfirm` copy becomes the merge wording (nothing is overwritten); restore goes through the merge engine.
7. `OfflineBanner` component mounted at the top of `settings/backup.tsx` (never disables the UI).

## Acceptance criteria

- [ ] `grep -n "introTitle\|onboarding.haveAccount\|totals\|deleteDriveConfirm2\|photosWifi\|GoogleMark" src/components/settings/GoogleAccountCard.tsx` ≥ 6.
- [ ] `ls src/components/ui/OfflineBanner.tsx`; `grep -n "OfflineBanner" src/app/settings/backup.tsx` ≥ 1; `grep -n "errors.driveQuota" src/i18n/fr.json src/i18n/en.json` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
