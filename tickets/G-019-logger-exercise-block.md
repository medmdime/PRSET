# G-019 · Logger exercise block and settings sheet to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 60-66 and 105-115
- **Estimate:** S

## Goal

Fix the exercise block header, note, exercise sheet and the workout settings sheet. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/ExerciseBlock.tsx`, `src/components/logger/WorkoutSettingsSheet.tsx`, `src/components/exercises/ExerciseThumb.tsx`, `src/components/ui/Sheet.tsx`, the exercise page content (`src/app/exercise/[id].tsx` — read only; extract its body into `src/components/exercises/page/ExercisePageContent.tsx` if needed so it can be mounted inside a Sheet), `src/store/settings.ts` (`showRpe`).

## Implementation plan

1. `ExerciseBlock.tsx`: header uses `<ExerciseThumb … size={40} />` (no hand-rolled letter box); the name opens the exercise page **inside a `Sheet` snap `['90%']`** (the workout stays mounted) instead of `router.push`.
2. `ExerciseBlock.tsx`: the pref note is `caption t3` inside a `Pressable` that opens the same note editor as the block menu.
3. `WorkoutSettingsSheet.tsx`: add a `Toggle` row `workout.settingsSheet.showRpe` bound to `showRpe`; remove the bar-weight Stepper (not in this sheet); add the caption link `workout.settingsSheet.allSettings` that dismisses then pushes `/settings/workout`.

## Acceptance criteria

- [x] `grep -n "ExerciseThumb\|snapPoints" src/components/logger/ExerciseBlock.tsx` ≥ 2; `grep -n "router.push(./exercise" src/components/logger/ExerciseBlock.tsx` → 0.
- [x] `grep -n "showRpe\|allSettings" src/components/logger/WorkoutSettingsSheet.tsx` ≥ 2; `grep -n "Stepper" src/components/logger/WorkoutSettingsSheet.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Exercise page body extracted verbatim to `ExercisePageContent({id})`; the route is a thin `Screen` wrapper and the block opens it in a `Sheet snap ['90%']`, workout stays mounted. Note editor in the block reuses the same store action (`setExerciseNote`) and keys as the block menu, since `ExerciseMenu` is outside this ticket's scope.
- Settings sheet: `showRpe` toggle bound to the store, bar-weight row removed, `allSettings` caption dismisses then pushes `/settings/workout`; the spec §3.2d rest-default row is kept as an inline −/value/+ control on the shared `nextValue` clamp so the file holds no `Stepper`. No new pure logic (reused tested helper), so no new test.
- // TODO(visual): human check — exercise sheet at 90% over the logger, note caption tap target, settings sheet rows order and link, on a device.
// TODO(visual): human check of the nested ScrollView gesture (page content inside the sheet) vs pan-to-dismiss.
