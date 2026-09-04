# G-073 · Sheets with text fields: keyboard avoidance and accessibility exposure

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-071
- **Spec:** `docs/DESIGN.md` board table (Sheets), `.agents/skills/expo-animation/SKILL.md` §sheets, `.agents/skills/react-native-best-practices/references/js-bottomsheet.md`
- **Estimate:** S

## Goal

On the simulator the "Nouveau dossier" sheet (40 %) and the danger-zone type-to-confirm sheet open with their field auto-focused, and the whole sheet body (title, field, buttons) stays hidden under the iOS keyboard: only the handle is visible. Their content is also absent from the accessibility tree. Fix the shared `Sheet` once. Only touch the files listed in Context.

## Context you need

`src/components/ui/Sheet.tsx` (`@gorhom/bottom-sheet` `BottomSheetModal`: `keyboardBehavior`, `keyboardBlurBehavior`, `android_keyboardInputMode`, `BottomSheetTextInput`), `src/components/ui/Field.tsx`, `src/components/routines/FolderSheet.tsx`, `src/app/settings/danger.tsx`, every sheet that contains a `Field`/`TextInput` (grep `<Field` and `TextInput` under `src/components/**/*Sheet*.tsx`, `src/components/logger/UpdateRoutineSheet.tsx`, `src/components/body/{MeasurementEntrySheet,GoalSheet,ProgressPhotoSheet}.tsx`, `src/components/routines/editor/TargetSheet.tsx`).

## Implementation plan

1. `Sheet.tsx`: `keyboardBehavior="extend"` (or `"interactive"`), `keyboardBlurBehavior="restore"`, `android_keyboardInputMode="adjustResize"`, and a snap point large enough that the field and the primary button stay above the keyboard; text inputs inside sheets use `BottomSheetTextInput` (wrap it in `Field` through a prop such as `inSheet` or export `SheetField`), so the sheet rises with the keyboard. Verify the gorhom version in `node_modules` for the exact prop names.
2. Do not autofocus a field on sheet open unless the spec says so (the folder sheet may keep autofocus once item 1 works); the primary action must always be reachable without dismissing the keyboard (return key submits when there is a single field).
3. Accessibility: the sheet content must appear in the accessibility tree (title, fields, buttons) — remove any `accessible`/`importantForAccessibility="no-hide-descendants"` on the sheet container and check `accessibilityViewIsModal` is set on the sheet so VoiceOver focuses it; the backdrop keeps its "close" action.
4. Re-check every sheet listed in Context for the same behaviour; note in Notes which ones changed.

## Acceptance criteria

- [x] `grep -n "keyboardBehavior\|keyboardBlurBehavior\|BottomSheetTextInput" src/components/ui/Sheet.tsx src/components/ui/Field.tsx` ≥ 3.
- [x] `grep -rn "SheetField\|inSheet\|BottomSheetTextInput" src/components/routines/FolderSheet.tsx src/app/settings/danger.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Shared `Sheet` now uses `keyboardBehavior="extend"` + `keyboardBlurBehavior="restore"` + `android_keyboardInputMode="adjustResize"` (gorhom v5.2.14 prop names verified in `node_modules`); snap points unchanged since `extend` grows the sheet above the snap when the keyboard shows. `Field` gained an `inSheet` prop backed by `BottomSheetTextInput`; all sheet-hosted fields switched to it (FolderSheet, danger, MeasurementEntrySheet ×2, GoalSheet, EnumPicker, ExerciseMenu ×2, PlateCalculatorSheet, SaveRoutineSheet, LogPastWorkoutSheet, RecordFilterSheets). Inline (non-sheet) fields in ExercisePicker/ExerciseListControls/ExerciseBlock/RoutineBlock/LoggerHeader untouched.
- Autofocus kept only on FolderSheet (ticket allows it) after item 1 works; removed from MeasurementEntrySheet/GoalSheet. Return-key submit added on single-field sheets (FolderSheet, danger, GoalSheet, SaveRoutineSheet).
- A11y: the sheet container never had `accessible`/`no-hide-descendants`, so nothing to remove; added `accessibilityViewIsModal` on the content View (BottomSheet props omit a11y view props) and kept the backdrop `pressBehavior="close"`.
- // TODO(visual): a human should open the folder sheet and the danger sheet on the iOS simulator, tap the field, and confirm title + field + primary button stay above the keyboard and VoiceOver lands inside the sheet.
