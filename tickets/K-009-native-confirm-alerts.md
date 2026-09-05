# K-009 · Confirmations are native alerts (abandon workout, delete…), not a translucent JS dialog

- **Status:** doing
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

- [ ] `grep -n "Alert.alert" src/store/dialog.ts | wc -l` ≥ 1; `grep -rn "DialogHost" src | wc -l` = 0.
- [ ] `bun test src/store` passes (mock `Alert`).
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
