# G-030 · Routine editor to spec (header actions, target sheet, target rows, add-set, empty state, save exit)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/04-routines.md` lines 95-160
- **Estimate:** S

## Goal

Make the routine editor match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/routine/edit.tsx`, `src/components/routines/editor/{RoutineBlock,TargetRow,TargetSheet}.tsx`, `src/store/routine-editor.ts` (`removeSet`, `restoreLastRemovedSet`), `src/domain/calc.ts` (kg↔lb), `src/lib/locale` (`useLocale`), i18n `routines.targets.*`, `workout.addSet`, `workout.menu.reorder`, `workout.setTypeSheetTitle`, `exercises.custom`, `routines.editor.emptyExercises`.

## Implementation plan

1. `edit.tsx`: Annuler (ghost sm) and Enregistrer (`success` sm) in the `Screen` accessory row; wrapper `Screen fixed` with content `paddingHorizontal: screenMargin` (no double padding); empty list renders `EmptyState` `routines.editor.emptyExercises`; saving goes `router.back()` + toast (detail push only when creating from nothing, if required).
2. `TargetSheet.tsx`: title `t('routines.targets.title', { n })` (store the row index in `present()`); weight written as kg (`toKg(weight, weightUnit)`) and displayed back in the user unit; labels `routines.targets.weight` above the stepper and `workout.setTypeSheetTitle` above the W/N/F/D segment; `formatNumber` uses `useLocale()`.
3. `TargetRow.tsx`: columns index (40) → pill + `t('setTypes.' + setType)` (64) → target text (flex 1), and the header columns in `RoutineBlock` use the same widths; swipe-left deletes the row (`removeSet`) with toast + `common.undo` → `restoreLastRemovedSet`.
4. `RoutineBlock.tsx`: add-set row `workout.addSet`, ghost h44; ⋯ menu gets `workout.menu.reorder` (dismiss, enter drag mode); the exercise name opens the exercise page as a modal (`presentation: 'modal'`) and shows the `exercises.custom` badge when custom.

## Acceptance criteria

- [x] `grep -n "routines.targets.title" src/components/routines/editor/TargetSheet.tsx` shows the `{ n }` interpolation; `grep -n "toKg\|useLocale" src/components/routines/editor/TargetSheet.tsx` ≥ 2.
- [x] `grep -n "workout.addSet\|workout.menu.reorder" src/components/routines/editor/RoutineBlock.tsx` ≥ 2; `grep -n "routines.editor.emptyExercises\|screenMargin" src/app/routine/edit.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- TargetSheet converts display weight ↔ kg at the edge (`kgToUnit` in, `unitToKg as toKg` out); row index is derived in `present()` from the set position. Reorder drag-mode reuses tested `moveChunk` (superset chunks move as one) with ↑/↓ buttons + Valider, since `DragList` (shared kit file, out of scope) has no programmatic drag API.
- Exercise name still pushes `/exercise/[id]` as a normal push: true `presentation: 'modal'` needs a `Stack.Screen` in shared `src/app/_layout.tsx` (out of scope, skipped per parallel-mode rule).
- No new pure logic was added (only reuse of tested `moveChunk`/`unitToKg`/`kgToUnit`), so no new test file. `bun run check` green: typecheck + eslint 0 warnings + 540 pass / 0 fail.
- // TODO(visual): human should check TargetSheet title shows "Série N — cible", the 40/64 header-row alignment, swipe-left delete affordance, and header Annuler/Enregistrer layout on a real device.
