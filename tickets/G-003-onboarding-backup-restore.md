# G-003 · Onboarding backup and restore flow to spec (shared RestoreFlow)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` §Backup/Restore (lines 285-330), `docs/screens/09-support-import-backup.md` §R1 (lines 220-260)
- **Estimate:** S

## Goal

Make the onboarding backup step and the settings restore route real: no `common.soon`, the full found / not-found / progress / done state machine, built once and used twice. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/onboarding/backup.tsx`, `src/sync/engine.ts`, `src/sync/drive.ts` (`findBackupFile`), `src/sync/google.ts` (`signIn`), `src/components/ui/{Sheet,EmptyState,Card,Button,GoogleMark}.tsx`, `src/store/settings.ts`, i18n keys `onboarding.restore.*`, `backup.*`, `google.notConfigured`, `errors.googleSignIn`, `common.offlineHint`.

## Implementation plan

1. Create `src/components/backup/RestoreFlow.tsx`: a component with states `idle → signingIn → searching → found | notFound → restoring → done | error`. `found` renders a `Card` with `backup.found` / `backup.foundDetail` (date, count, size from `findBackupFile`) + `backup.mergeNote` and a primary `backup.restoreCta` + ghost `backup.keepLocal`; `notFound` renders `EmptyState` with `backup.notFoundTitle` / `backup.notFoundBody` and two actions `backup.enable` + `backup.otherAccount` (add a second optional action prop to `EmptyState` if it only has one `cta`); `restoring` shows `backup.restoring` in a `Sheet` with a spinner; `done` shows `backup.doneTitle` / `backup.doneDetail` + `common.continue`; `error` shows `errors.googleSignIn` (sign-in) or `onboarding.restore.error` (restore) with retry. Offline (NetInfo) → `EmptyState` `common.offline` with retry. Props: `onDone(outcome)`, `onKeepLocal()`. Restore always goes through the merge engine (`sync('restore')`), never an overwrite.
2. `src/app/onboarding/backup.tsx` restore mode renders `RestoreFlow`; `onKeepLocal` keeps `syncEnabled = true` and goes to `/onboarding/profile`; success toast `onboarding.restore.doneToast`.
3. Same file, propose mode: replace both `t('common.soon')` with `t('google.notConfigured')` (button stays disabled) and the offline caption with `common.offlineHint`; on success `set({ syncEnabled: true })` before `void sync('manual')`; on failure toast `common.error`.
4. Same file: the Google CTA is a dedicated white-surface h56 button with the `GoogleMark` leading icon and `textColor={c.ink}` (`accessibilityLabel` = `onboarding.backup.google`), not the generic `OnboardingShell.primaryTitle`.
5. New route `src/app/settings/backup/restore.tsx` (title `backup.restoreTitle`, `Screen back`) rendering `RestoreFlow` with `onDone` → `router.back()` + toast `settings.pages.backup.done`. Register it in `src/app/settings/_layout.tsx` if that layout lists screens.

## Acceptance criteria

- [x] `grep -rn "common.soon" src/app/onboarding/backup.tsx` → 0 matches.
- [x] `grep -n "RestoreFlow" src/app/onboarding/backup.tsx src/app/settings/backup/restore.tsx` → both import it.
- [x] `grep -n "found\|notFound\|restoring\|done" src/components/backup/RestoreFlow.tsx` shows the state machine.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Shared `RestoreFlow` (spec 09 §R1) used by onboarding restore and the new
  `/settings/backup/restore` route; restore merges via `sync('restore')`, never
  overwrites. Offline goes through `expo-network` (STACK API, not NetInfo).
- White Google button uses the `c.primary`/`c.ink` tokens (no literal) so it is
  white in the default dark register; propose-mode dock is now "Plus tard".
- `settings/_layout.tsx` lists no screens, so no registration change was needed.
- // TODO(visual): human eye on the found Card, the restoring Sheet, and the
  propose-mode dock (single "Plus tard" primary + branded Google button in body).
