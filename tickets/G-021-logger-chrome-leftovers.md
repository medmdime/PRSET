# G-021 · Logger chrome leftovers: reorder screen, hub Répéter, header chevron, minimise gesture, past chrono

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 20-26, 43-45, 230-238
- **Estimate:** S

## Goal

Fix the small logger chrome gaps. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/logger/reorder.tsx`, `src/app/(tabs)/workout.tsx`, `src/components/logger/LoggerHeader.tsx`, `src/components/logger/WorkoutPresentationProvider.tsx`, `src/store/active-workout.ts` (`useChrono`), `src/components/exercises/ExerciseThumb.tsx`.

## Implementation plan

1. `reorder.tsx`: rows h64 = 44-pt drag handle (`IconDragHandle`, touch target 44) + `ExerciseThumb size 32` + name; drop the English "sets" line; container gets `paddingTop: insets.top + 8`, `paddingHorizontal: screenMargin`, card radius `radius.card`.
2. `(tabs)/workout.tsx`: "Répéter la dernière séance" is rendered only when there is a completed workout (hidden otherwise), `variant="ghost"`, title prefixed with ↺ (`IconRepeat` leading), disabled while a workout is active.
3. `LoggerHeader.tsx`: a 14-pt `IconChevronDown` (`c.t3`) next to the title inside the Pressable.
4. `WorkoutPresentationProvider.tsx`: hoist the JS callback (`useCallback`) and call `runOnJS(back)()` — never create the arrow inside the worklet.
5. `active-workout.ts` `useChrono`: in past-log mode return "—" until an end time is set.
6. `src/app/logger/index.tsx`: when there is no active workout (cold start on `/logger`, deep link, stale state) `router.replace('/(tabs)/workout')` — never `router.back()` (the simulator shows "The action 'GO_BACK' was not handled" and a black screen).

## Acceptance criteria

- [ ] `grep -n "sets" src/app/logger/reorder.tsx` → 0 English literal; `grep -n "ExerciseThumb\|screenMargin" src/app/logger/reorder.tsx` ≥ 2.
- [ ] `grep -n "runOnJS(() =>" src/components/logger/WorkoutPresentationProvider.tsx` → 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
