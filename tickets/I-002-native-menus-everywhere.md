# I-002 · Every ⋯ is a native menu (MenuView), sheets stay only for inputs

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-012
- **Spec:** https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/menu/ ; `docs/screens/03-logger.md`, `docs/screens/04-routines.md`, `docs/screens/05-exercises.md`
- **Estimate:** M

## Goal

The user wants the same native ⋯ menu everywhere (the routine card and home card already use `MenuView`).
Menus that are still bottom sheets full of buttons must become `MenuView` actions; a bottom sheet is kept only
when the action needs an input (note text, bar weight, rest duration, superset pick).

## Context you need

`src/components/logger/ExerciseMenu.tsx` (hosted in a Sheet from `src/app/logger/index.tsx` — replace the host by
rendering the `MenuView` around the ⋯ `IconButton` inside `ExerciseBlock`'s header; you may edit the ⋯ trigger lines of
`src/components/logger/ExerciseBlock.tsx` only), `src/components/logger/WorkoutMenu.tsx` + `LoggerHeader.tsx` (logger ⋯),
`src/components/exercises/page/ExercisePageContent.tsx` and `src/app/exercise/[id].tsx` (exercise page ⋯, custom exercises),
`src/components/routines/editor/RoutineBlock.tsx` (block ⋯), `src/components/routines/FolderRow.tsx` (folder ⋯),
`src/components/home/WorkoutCard.tsx` and `src/components/routines/RoutineMenu.tsx` as the reference implementation.
`MenuView` API: `actions=[{ id, title, image?, attributes: { destructive } }]`, `onPressAction={({ nativeEvent }) => nativeEvent.event}`,
`shouldOpenOnLongPress={false}`.

## Implementation plan

1. Logger exercise ⋯: `ExerciseBlock` renders `<MenuView>` around its ⋯ button with actions note / superset (create or
   break) / replace / reorder / rest timer / bar weight (barbell only) / remove (destructive). The note, bar-weight and
   rest sheets move to a small `ExerciseInputSheets` component mounted next to the block (or kept in `ExerciseMenu.tsx`
   exporting them) and are presented from the menu callbacks — never a sheet of buttons.
2. Logger header ⋯ (`WorkoutMenu`): `MenuView` with adjust start time / workout settings / cancel workout (destructive);
   the two sheets stay as input sheets.
3. Exercise page ⋯ and routine editor block ⋯ and folder ⋯: same conversion.
4. Remove the now-unused Sheet hosts and i18n keys stay (menus reuse the same labels).
5. Every destructive action goes through the existing `confirm()` dialog as today.

## Acceptance criteria

- [x] `grep -rln "MenuView" src/components/logger src/components/exercises/page src/components/routines/editor src/components/routines/FolderRow.tsx | wc -l` ≥ 4.
- [x] `grep -n "<Sheet" src/components/logger/WorkoutMenu.tsx src/components/logger/ExerciseMenu.tsx` shows only input sheets (note, bar, rest, start time, settings) — no sheet whose children are only `<Button>` rows.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- All five ⋯ menus are now native `MenuView` (tap, `shouldOpenOnLongPress={false}`), except `FolderRow` which opens on long-press (`shouldOpenOnLongPress`) so a single tap still toggles expand; destructive flags mirror the old red buttons (workout abandon/delete, folder delete) and every existing `confirm()` is preserved.
- `LoggerExerciseList.tsx` (not in the ticket scope) needed a 3-line change to drop the `onMenu` passthrough after the Sheet hosts were removed; no i18n keys added or removed.
// TODO(visual): human should check menu anchoring/labels on device — logger block ⋯, logger header ⋯, exercise page ⋯ (custom only), routine editor block ⋯, folder long-press menu.
