# G-020 · Logger exercise menu: bar options and in-place superset selection

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 65 and 250-256
- **Estimate:** S

## Goal

Replace the bar-weight stepper by the 20/15/10/Autre options and make superset linking an in-place selection mode. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/ExerciseMenu.tsx`, `src/components/logger/ExerciseBlock.tsx` (only the checkbox rendering in selection mode), `src/store/logger-ui.ts` or `useLoggerUi` (add `supersetPick` state), `src/app/logger/index.tsx` (banner + dock), i18n `workout.block.barOptions.*`, `workout.block.supersetLink`, `workout.superset.pick`.

## Implementation plan

1. Bar weight row only when `view.equipment === 'barre'`; options `workout.block.barOptions.b20/b15/b10/custom`, `custom` reveals a numeric `Field`; writes through the existing prefs repo.
2. Superset: choosing "Superset" in the menu dismisses it and enters a selection mode in `useLoggerUi` (`supersetPick: { sourceId, selected: string[] }`); every other block shows a checkbox; a top banner shows `workout.superset.pick` + `common.cancel`; the dock button reads `t('workout.block.supersetLink', { count })` and links through the existing store action; remove the separate superset sheet.

## Acceptance criteria

- [x] `grep -n "barOptions" src/components/logger/ExerciseMenu.tsx` ≥ 3; `grep -n "Stepper" src/components/logger/ExerciseMenu.tsx` → 0.
- [x] `grep -rn "supersetLink\|workout.superset.pick" src/components/logger src/app/logger` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Bar sheet now shows b20/b15/b10/custom option buttons (immediate write via `setExercisePrefs`) with a validated custom `Field` (`isValidBar`); the row only renders for `equipment === 'barre'`.
- Superset sheet removed: menu entry dismisses and starts `supersetPick` in `useLoggerUi`; blocks show a 44-pt checkbox, banner shows `workout.superset.pick` + cancel, dock links via existing `createSuperset` (count = source + selected).
- New pure `toggleSupersetPick` in `src/domain/supersets.ts` with `supersets.test.ts`; `bun run check` green (531 pass, 0 fail).
- // TODO(visual): human eye on the pick banner/dock spacing and checkbox alignment in the logger list.
