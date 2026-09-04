# H-012 · Expo UI drop-ins: native BottomSheet, Menu and DateTimePicker replace gorhom, dropdown-menu and datetimepicker

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-073, H-001, H-007
- **Spec:** `.agents/skills/expo-ui/SKILL.md` + `references/drop-in-replacements.md`, https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/{bottomsheet,menu,datetimepicker}/, `node_modules/@expo/ui/build/community/*/*.d.ts`
- **Estimate:** M

## Goal

The user wants the native feel: sheets that move with the keyboard, real context menus and the system date picker. `@expo/ui` ~57.0.15 is already installed. Migrate the shared kit so every caller keeps its API. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` (`.d.ts`) before using it.

## Context you need

`src/components/ui/Sheet.tsx` (keep `SheetHandle` `present/dismiss`, `snapPoints`, `title`; implement with `BottomSheet` + `BottomSheetView` from `@expo/ui/community/bottom-sheet`, `index={-1}` closed, `enablePanDownToClose`, `onClose`), every sheet caller (grep `@/components/ui/Sheet`), `src/components/logger/NumericKeyboard.tsx` (stays custom: it is a keyboard panel, not a sheet), the three ⋯ menus (`src/components/home/WorkoutCard.tsx` + `src/app/(tabs)/index.tsx` from H-001, `src/components/routines/RoutineCard.tsx` + `RoutineMenuSheet.tsx`, `src/components/logger/ExerciseMenu.tsx`, `src/components/workout/detail/DetailHeader.tsx`) → `MenuView` from `@expo/ui/community/menu` (actions with `attributes.destructive`, `image` SF Symbols on iOS), date/time pickers (`src/app/profile/edit.tsx`, `src/components/body/WeighInReminderSheet.tsx`, `src/components/settings/ReminderRow.tsx`, `src/components/body/MeasurementEntrySheet.tsx`) → `DateTimePicker` from `@expo/ui/community/datetime-picker` (`onValueChange`; no `minuteInterval` — round to 5 min in code), `package.json` (remove `@gorhom/bottom-sheet`, `@react-native-community/datetimepicker`, `@rn-primitives/dropdown-menu` if unused), `docs/STACK.md`, `CLAUDE.md` (the "no @expo/ui" rule is replaced by "@expo/ui drop-in replacements are the sheet, menu and date picker; no @expo/ui for page layouts").

## Implementation plan

1. `Sheet` on `@expo/ui` BottomSheet: same handle API; title row and content inside `BottomSheetView`; a field inside a sheet must stay visible above the keyboard (native SwiftUI sheet behaviour — verify by reading the `.d.ts` and the docs; if the sheet does not move on iOS, add `KeyboardAvoidingView` inside `BottomSheetView`); backdrop tap closes; a11y: sheet content reachable (VoiceOver).
2. Menus: `MenuView` wraps the ⋯ `IconButton`; actions from the same i18n labels; destructive delete; `onPressAction` dispatches by `nativeEvent.event` id; remove the dropdown-menu portal code and the sheet-based menus.
3. Date/time pickers: `DateTimePicker` (`mode`, `display`), 5-minute rounding for reminders, birth date with `maximumDate` today.
4. Remove the replaced dependencies from `package.json` and `docs/STACK.md` when nothing imports them (grep); keep `@rn-primitives/*` for the other primitives.
5. Rules: update `CLAUDE.md` hard rules line about `@expo/ui` and `docs/STACK.md` (`@expo/ui` row: drop-in replacements only).

## Acceptance criteria

- [x] `grep -rn "@gorhom/bottom-sheet\|@react-native-community/datetimepicker\|@rn-primitives/dropdown-menu" src package.json` → 0.
- [x] `grep -rn "@expo/ui/community/bottom-sheet" src/components/ui/Sheet.tsx` = 1; `grep -rln "@expo/ui/community/menu" src` ≥ 3; `grep -rln "@expo/ui/community/datetime-picker" src` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Sheet keeps its handle API on the native BottomSheet (`index={-1}`, `enablePanDownToClose`, `onClose`); the `.d.ts` states native sheets move with the keyboard automatically, so no KeyboardAvoidingView was added; `scrim` stays a no-op prop for caller compat.
- Menus migrated in WorkoutCard, RoutineMenu (new; RoutineMenuSheet deleted, its 3 route callers now pass onMove/onShare with a screen-mounted RoutineShareSheet) and DetailHeader; ExerciseMenu stays a button list inside the logger Sheet because its actions open sub-sheets and its trigger lives in ExerciseBlock.tsx, outside this ticket's scope.
- Stale `RoutineMenuSheet` mention in a RoutineShareSheet comment left untouched (out of scope); CLAUDE.md already carried the new `@expo/ui` rule so only STACK.md changed; `bun install` re-ran, lockfile clean.
- // TODO(visual): human eye needed on device for sheet rising above the keyboard with a focused field, VoiceOver confinement in sheets, and native menu anchor positions on iOS/Android.
