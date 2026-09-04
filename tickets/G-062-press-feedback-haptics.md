# G-062 · Press feedback on every row and card; haptics opt-in only

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-009, G-023, G-034, G-044, G-050
- **Spec:** `.agents/skills/expo-animation/SKILL.md` §7–§8, `docs/DESIGN.md` §Motion (haptics table)
- **Estimate:** S

## Goal

Give every tappable row/card the pressed state and stop navigation buttons from vibrating. Every numbered item is independent; do them all. Only touch the files listed in Context. Check the real API in `node_modules` before using a function from memory.

## Context you need

new `src/components/ui/PressableScale.tsx` (copy the `onPressIn`/`onPressOut` + `withSpring(PRESS_SCALE, spring("ui"))` block from `Button.tsx`), `src/components/ui/Button.tsx`, `src/components/routines/RoutineCard.tsx`, `src/components/exercises/ExerciseRow.tsx`, `src/components/records/RecordRow.tsx`, `src/components/settings/Row.tsx`, `src/components/home/WorkoutCard.tsx`, `src/components/profile/Shortcuts.tsx`, `src/components/body/PhotoTile.tsx`, `src/components/routines/ProgramCard.tsx`, `src/lib/haptics.ts`.

## Implementation plan

1. `PressableScale`: a `Pressable` wrapper (same props) that scales to 0.97 on press-in with `spring('ui')` and back on release, respects reduce motion, forwards `accessibilityRole="button"` by default.
2. Use it for the row/card Pressables listed in Context (keep their layout and a11y props unchanged).
3. `Button.tsx`: default `haptic = 'none'`; opt in with `haptic="light"` only at commit sites: validate a set, finish workout (Terminer), destructive confirm buttons, save actions that write data. Navigation and cancel buttons never vibrate. Grep every `<Button` to decide and list the opted-in sites in Notes.

## Acceptance criteria

- [x] `ls src/components/ui/PressableScale.tsx`; `grep -rln "PressableScale" src/components` ≥ 8.
- [x] `grep -n "haptic = .none." src/components/ui/Button.tsx` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- PressableScale copies Button's press block (PRESS_SCALE + spring('ui'), .get()/.set()) and skips the scale under useReducedMotion; used in RoutineCard, ExerciseRow, RecordRow, settings Row, WorkoutCard (×2), Shortcuts, PhotoTile, ProgramCard (9 usages, layout/a11y unchanged).
- Button default is now haptic='none'. Opted in with haptic="light": LoggerHeader Terminer, exercise-note save, FolderSheet save, SaveRoutineSheet save, UpdateRoutineSheet confirm, routine/edit + exercise/edit + profile/edit saves, import/mapping import. Already covered without a prop: set validate (SetRow manual light), summary save (manual medium), program save (manual success), measurement/goal/photo saves + picker confirm (manual light), destructive confirms (ConfirmDialog + danger screen manual rigid).
- Left without haptic (navigation/cancel/draft-edit, per ticket): start-workout buttons, import/index dual button (navigates when mapping needed), TargetSheet validate (draft edit; the routine save vibrates), archive/remove-photo (go through ConfirmDialog rigid).
- // TODO(visual): press-scale feel (0.97/spring-ui) and the reduced-motion no-scale path need a human eye on device; cannot be judged from code.
