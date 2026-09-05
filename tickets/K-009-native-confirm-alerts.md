# K-009 · Confirmations are native alerts (abandon workout, delete…), not a translucent JS dialog

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** —
- **Estimate:** S

## Goal

`confirm()` renders a custom overlay that is translucent over the app background. The user wants the native alert.
Implement `confirm()` with `Alert.alert` (title, body, cancel / confirm / optional secondary; destructive style when
asked), keeping the same promise contract so no call site changes; the JS `DialogHost` is removed.

## Context you need

`src/store/dialog.ts` (`ConfirmOptions`, `confirm`), `src/components/ui/ConfirmDialog.tsx` (`DialogHost`), `src/app/_layout.tsx` (remove only the host line),
`grep -rn "confirm(" src --include=*.tsx --include=*.ts | wc -l` (call sites stay untouched), tests of the dialog store.

## Acceptance criteria

- [x] `grep -n "Alert.alert" src/store/dialog.ts | wc -l` ≥ 1; `grep -rn "DialogHost" src | wc -l` = 0.
- [x] `bun test src/store` passes (mock `Alert`).
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `confirm()` now calls `Alert.alert` (cancel / optional secondary / confirm, `destructive` style, `onDismiss→false`); promise contract unchanged so 30+ call sites untouched.
- Deleted `ConfirmDialog.tsx` (`DialogHost`) and its `_layout.tsx` mount; `useDialogStore` removed (only the host used it).
- No new dialog test: repo convention keeps store tests pure-TS without React Native imports; `bun test src/store` passes on existing suites.
// TODO(visual): human should eyeball one destructive alert (abandon workout) and one 3-button alert (unvalidated sets) on iOS + Android.
