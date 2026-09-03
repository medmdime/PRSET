# F-006 · Logger defects: keyboard, set-type popover, menus, picker, timer, gestures, targets

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-003, F-004
- **Spec:** `docs/screens/03-logger.md` (every element, label, key), `specs/13-maquettes-logger.md` §13.3–13.5, `docs/audits/2026-09-03-mid-session-audit.md` §4
- **Estimate:** L

## Goal

The logger behaves as `docs/screens/03-logger.md` describes. Every item below is a verified gap;
each names the file and the spec element.

## Context you need

- Read `docs/screens/03-logger.md` §3.1, §3.2, §3.3, the set-type popover, keyboard, rest timer and
  workout-settings sections before touching code. Labels and keys come from there.
- Files: `src/components/logger/{SetRow,SetTable,NumericKeyboard,ExerciseBlock,ExerciseMenu,WorkoutMenu,WorkoutSettingsSheet,RestQuickSetSheet,TimerRing,StaleWorkoutSheet}.tsx`,
  `src/components/exercises/ExercisePicker.tsx`, `src/app/logger/index.tsx`, `src/app/(tabs)/workout.tsx`,
  `src/store/{logger-ui,timer,active-workout}.ts`.

## Implementation plan

1. Keyboard (`NumericKeyboard.tsx`, `logger-ui.ts`)
   - Pan-down dismiss must call `blur()` (clear focus in `logger-ui`) so the panel is not stuck hidden.
   - Stepper −/+ fire twice per tap (`onPressIn` at `:216` and `onPress` at `:340/:349`): keep the
     `onPressIn` (feedback at pointer-down) and remove the `onPress` handlers.
   - 🧮 button only when the focused field is `weight`.
   - `previousPerformance` is queried on every render (`:108,:242`): compute once per focused set in
     a `useMemo` keyed by `(workoutExerciseId, setIndex)`.
   - Delete the duplicated `digitsFromDuration`/`formatDigitsToMSS` in `logger-ui.ts:41-55` and import
     them from `src/domain/keypad.ts`; delete the dead `nextField/prevField/pendingUndo` block if unused.
2. Set row (`SetRow.tsx`)
   - Set-type popover content per spec: title `workout.setTypeSheetTitle`, four rows W/N/F/D with the
     colour dot, letter and description (`setTypes.W` … `setTypes.D`), then "Supprimer la série"
     (`workout.deleteSet`, `fail` tone); picking closes the popover.
   - Type letters and colours from `setTypes.short.*` + `c.warm/c.fail/c.drop`; N shows "—" in the pill.
   - Pan gesture: create it once with `useMemo`; read React state through a shared value or `runOnJS`,
     never directly in the worklet.
   - Fields: `NumberDisplayField` height 40, radius 12, `c.s2` + hairline (board SetRow card).
3. Block header and menu (`ExerciseBlock.tsx`, `ExerciseMenu.tsx`)
   - Tapping the exercise name opens the exercise page as a sheet/route (`/exercise/[id]`), not the
     replace picker. "Remplacer" stays in the ⋯ menu.
   - "Timer de repos" item: open `RestQuickSetSheet` for this exercise (writes `exercise_prefs.restSeconds`),
     no more `common.soon`.
   - "Supprimer l'exercice": remove, then toast `workout.block.removedToast` with `common.undo`
     restoring the block (store keeps the removed tree for 5 s).
   - Superset pick rows: exercise names via `resolveExercise`, checkbox icon, borders from tokens.
4. Hub and dialogs (`workout.tsx`, `InProgressCard.tsx`, `WorkoutMenu.tsx`, `logger/index.tsx`)
   - "Répéter la dernière séance" disabled while a workout is active (no error toast).
   - Abandon dialog: confirm `workout.abandonDialog.confirm` ("Abandonner"), cancel
     `workout.abandonDialog.cancel` ("Continuer la séance"), destructive styling; same in the footer
     "Annuler la séance" and in the workout ⋯ menu (item styled destructive).
   - Active-workout guard when starting another: `confirm()` with resume/replace
     (`workout.alreadyActiveTitle/Resume/Replace`), not a toast.
5. Picker (`ExercisePicker.tsx`): "Annuler" button in the header (`common.cancel`), search field
   `autoFocus`, clear ✕ inside the field when non-empty, `haptics.selection()` on select, the
   bottom dock hidden when 0 selected.
6. Reorder (`DragList.tsx`, `logger/reorder.tsx`): real long-press drag with Gesture Handler +
   Reanimated (`spring('reorder')`, item lifts scale 1.03, others slide), superset chunks move as one
   (`chunkOf`), a11y actions "Monter"/"Descendre" (`common.moveUp/moveDown`, add FR+EN if missing).
   `DragList` must resync when `data` changes (derive order from `data` ids).
7. Workout settings sheet: the five rows from the spec (rest default, auto-start, superset rest, keep
   awake, bar weight) bound to `useSettings`; "Tous les réglages" navigates to `/settings` once T-110
   exists — until then hide the row (no `common.soon`).
8. Timer (`TimerRing.tsx`, `RestQuickSetSheet.tsx`, `timer.ts`): the ring's plate arcs unload one by
   one as time passes (animate `dasharray` offsets with `withSpring`/`withTiming` — Skia values, not
   touchable, timing allowed); quick-set sheet shows the current global value and a "Réglage global"
   link; `adjust()` minimum 15 s.
9. Stale sheet (`StaleWorkoutSheet.tsx`): "Je m'entraîne encore" persists `staleDismissedAt` in
   `logger-ui` (MMKV) so the sheet does not re-present on every foreground; scrim tap does not dismiss.
10. Gestures (`logger/index.tsx`, `WorkoutPresentationProvider.tsx`): header pan follows the finger
    1:1 (translateY = dy, not 300 → screen height); release uses `projectToAnchor`; remove the double
    slide-in (either the Stack `slide_from_bottom` or the manual translate from `SCREEN_H`, not both);
    `minimise()` runs `router.back()` after the spring settles (`withSpring` callback + `runOnJS`).
11. Touch targets in the logger: ⋯ and ⏱ `IconButton` 44, RPE chips 36 with `hitSlop`, set pill and ✓
    keep 28/32 with `hitSlop={10}`.
12. Locale: create `src/lib/locale.ts` `useLocale(): 'fr' | 'en'` and `getLocale()`; replace every
    hardcoded `'fr'` in `resolveExercise(...)` calls (`grep -rn "'fr')" src/app src/components src/store`).

## Acceptance criteria

- [ ] Drag the keyboard down, tap the same field again: the keyboard reopens (human).
- [ ] Tap "+" on the keyboard stepper once: the value increases by exactly one step (human).
- [x] `grep -rn "common.soon" src` → 0 matches.
- [x] `grep -rn "'fr')" src/app src/components src/store` → 0 matches.
- [ ] Set-type popover shows four described rows and "Supprimer la série" (human).
- [x] A test for the pure reorder helper: `src/domain/reorder.test.ts` (move item with its superset chunk).
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Summary and celebration (F-007). Share image (T-023). Settings screen (T-110).

## Notes (filled by the implementer)

- This session fixed the 6 React Compiler lint errors without disabling rules: DragList now syncs
  refs in effects and its gesture worklet touches only shared values + runOnJS callbacks;
  NumericKeyboard derives the focused set during render and its prev query is guarded on the block id.
- Celebration share button hidden until T-023 owns /logger/share (no dead navigation, no common.soon).
- // TODO(visual): keyboard pan-down reopen on device.
- // TODO(visual): stepper + increments exactly one step per tap.
- // TODO(visual): set-type popover shows W/N/F/D rows with dots/descriptions + delete row.
