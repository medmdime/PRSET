# H-015 · Logger: deleting an exercise or a set must not crash

- **Status:** done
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

- [x] `grep -n "removeExercise\|removeSet" src/store/active-workout.test.ts` ≥ 4 (new cases).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Store is the single choke point: `removeExercise`/`deleteSet` (live + edit) now discard debounced keystroke writes for doomed sets, blur a focus that pointed at them, trim/cancel `supersetPick` referencing the block, and `skip()` the rest timer of a removed exercise. Undo toasts already existed on both paths (`ExerciseMenu`, `SetRow`); indexes renumber via `displayNumbers`; the logger list is a `FlatList` keyed by id so no DragList/exiting-callback change was needed.
- `active-workout.ts` no longer statically imports `@/db/client`: all actions resolve the db through `storeDb()` (real client lazy, `__setStoreDbForTests` under bun test, same pattern as `__setSyncDeps`). Needed because a failed native evaluation poisons the shared registry: engine's `syncPhotos` default `getDb` evaluates the real client (caught internally) and any later `mock.module('@/db/client')` in the same `bun test` run silently stops applying — diagnosed, engine/photos untouched as out of scope.
- `// TODO(visual):` on device, confirm the keyboard slides away when its set is deleted, the rest banner fades on exercise delete, and the swipe-to-delete spring looks right; store-level behaviour is covered by 6 tests.
- No new i18n keys, no dependency changes.
- Orchestrator: the first merge attempt was reverted because the full `bun test` hung (interaction between this ticket's store test and the H-022 wipe); fixed on this branch with `src/lib/wipe-hooks.ts`, suite green at 646 tests.
