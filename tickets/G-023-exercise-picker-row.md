# G-023 · Exercise picker and row to spec (title, returnTo, sort menu, no debounce, dock, a11y, margins)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 150-175, `docs/screens/05-exercises.md` §rows and §picker
- **Estimate:** S

## Goal

Make the picker and the shared exercise row match both specs. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/exercises/ExercisePicker.tsx`, `src/components/exercises/ExerciseRow.tsx`, `src/components/exercises/ExerciseThumb.tsx`, `src/components/exercises/ExerciseFilterSheet.tsx` (create if missing), `src/app/exercise/edit.tsx` (only the `returnTo` handling on save), i18n `exercises.rowA11y`, `exercises.customA11y`, `exercises.playMedia`, `exercises.sort.label`, `exercises.emptySearch.*`, `workout.block.replace`.

## Implementation plan

1. Picker title = `workout.block.replace` in replace mode, else `workout.picker.title`; the title uses `variant="screenTitle"`; container `paddingHorizontal: screenMargin` + `paddingTop: insets.top + 8`.
2. "Créer" pushes `/exercise/edit?returnTo=picker`; on save the editor returns and the new exercise is pre-selected.
3. Sort is a caption `Pressable` `t('exercises.sort.label')` + current value opening a small popover (`@rn-primitives/popover` or `dropdown-menu`) with the three options, not a SegmentedControl.
4. Search: pass `query` straight to `searchIndex` on every keystroke (remove the debounce).
5. Dock: Ajouter `size="lg"` flex 1, superset `variant="secondary" size="md"`, translucent `c.chrome` dock background; the ✕ is `IconClose`, not the "✕" character.
6. Filters: two chips opening `ExerciseFilterSheet` (snap 70 %) instead of inline chip rows; empty search uses `exercises.emptySearch.title/body/cta`.
7. `ExerciseRow.tsx`: height 64 (and `ROW_H = 64` in `ExerciseListView.tsx`); `accessibilityLabel` = `t('exercises.rowA11y', { name, muscle, equipment })` + `, ${t('exercises.customA11y')}` when custom + the selection position when selected; the "Perso" badge is a micro-caps pill (`c.s2` bg, `t2` text, h20), not a `Chip`.
8. `ExerciseThumb.tsx`: when playable, `accessibilityRole="button"` + `accessibilityLabel={t('exercises.playMedia')}`; when not playable render a plain `View` so the row stays tappable.

## Acceptance criteria

- [x] `grep -n "debounce\|SegmentedControl\|✕" src/components/exercises/ExercisePicker.tsx` → 0.
- [x] `grep -n "exercises.rowA11y\|height: 64" src/components/exercises/ExerciseRow.tsx` ≥ 2; `grep -n "ROW_H = 64" src/components/exercises/ExerciseListView.tsx` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- All 8 items done in `ExercisePicker` (screenTitle title, `returnTo=picker` create flow, popover sort, no debounce, chrome dock with `IconClose`, two filter chips over the existing 70 % `ExerciseFilterSheet`, `emptySearch` keys), `ExerciseRow` (h64, `rowA11y`+custom+position label, s2 micro pill), `ExerciseThumb` (button/View split), `ROW_H = 64`, `returnTo` pre-select via a new `preselectId` field in `src/store/picker.ts` (outside the listed Context but required by item 2), plus `exercises.selectedPosition` FR+EN and `row-a11y.ts` + test.
- // TODO(visual): human eye needed for popover anchoring/width, dock translucency over the list, screenTitle size, and the Perso pill rendering at font scale 1.3.
