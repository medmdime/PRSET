# H-015 · Logger: deleting an exercise or a set must not crash

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-057, G-058, G-061
- **Spec:** `docs/screens/03-logger.md` §block menu, §set row swipe
- **Estimate:** S

## Goal

The user reports a crash when deleting inside a session. Reproduce both paths (block menu → Supprimer de la séance; set row swipe → delete) on the simulator or with unit tests on the store, fix the cause, and add regression tests. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` (`.d.ts`) before using it.

## Context you need

`src/store/active-workout.ts` (`removeExercise`, `removeSet`, the debounced flush from G-057), `src/db/repo/workouts.ts`, `src/components/logger/{ExerciseMenu,ExerciseBlock,SetRow,SetTable}.tsx`, `src/hooks/use-previous-performance.ts`, `src/store/timer.ts` (rest timer referencing a removed set).

## Implementation plan

1. Store tests: remove the exercise that owns the focused field, the exercise with a running rest timer, the last set of an exercise, a set while a debounced write is pending — none may throw; the DB state matches after flush.
2. UI: after removal the focused field/keyboard closes, the rest banner for that exercise ends, indexes renumber, the `DragList`/layout animations do not reference unmounted rows (check `useLoggerUi` state cleanup and `Animated` exiting callbacks with `scheduleOnRN`).
3. Undo toast (`common.undo`) on both deletions as the spec says.

## Acceptance criteria

- [ ] `grep -n "removeExercise\|removeSet" src/store/active-workout.test.ts` ≥ 4 (new cases).
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
