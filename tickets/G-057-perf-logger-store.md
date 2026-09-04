# G-057 · Performance: active-workout store, workout tree query, rest-timer tick, batched bests

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-014, G-016, G-017, G-020, G-021
- **Spec:** Callstack RN best practices (js-lists, js-react-compiler, js-animations-reanimated)
- **Estimate:** S

## Goal

Take the heavy work off the logger keystroke path. Every numbered item is independent; do them all. Only touch the files listed in Context. Follow the review guardrails of the skill: change what the item says, measure nothing speculative, add no memoisation the item does not ask for.

## Context you need

`.agents/skills/react-native-best-practices/SKILL.md` and the references named per item; `src/store/active-workout.ts` (+ tests), `src/db/repo/workouts.ts` (`assembleTree`, + tests), `src/db/repo/records.ts` (add `getBestsFor(db, exerciseIds[])`, + test), `src/store/timer.ts`, `src/app/logger/summary.tsx` (only the `getBests` loop).

## Implementation plan

1. `active-workout.ts` `updateSet`: keep only the optimistic `set({ workout: next })` on the keystroke path; flush the SQLite write (`workoutsRepo.updateSet`) debounced ~300 ms and on `toggleSet` / blur / minimise / finish; no `getActiveWorkout(db)` re-read after each keystroke. Keep the data safe: a pending flush must complete before `finish`, `abandon` and app background (AppState).
2. Same function: rebuild only the exercise that owns `setId` (`ex.sets.some(s => s.id === setId) ? { ...ex, sets } : ex`) so untouched `ExerciseBlock`s keep their identity.
3. `workouts.ts` `assembleTree`: one `inArray(workoutSets.workoutExerciseId, ids)` query grouped in JS instead of one select per exercise (pattern of `workoutCardPreviews`).
4. `timer.ts`: tick at 1000 ms (display is second-granular) — or drive `TimerRing` from a shared value derived from `endsAt`; either way no 250 ms React re-render.
5. `records.ts`: `getBestsFor(db, exerciseIds)` batched; `summary.tsx` calls it once and indexes by exercise id.

## Acceptance criteria

- [ ] `grep -n "getActiveWorkout(db)" src/store/active-workout.ts` shows no call inside `updateSet`; `grep -n "250" src/store/timer.ts` → 0.
- [ ] `grep -n "inArray" src/db/repo/workouts.ts` ≥ 2; `grep -n "getBestsFor" src/db/repo/records.ts src/app/logger/summary.tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; changed pure logic keeps or extends its tests.

## Notes (filled by the implementer)

-
