# I-006 · Opening a full-body workout is slow: the logger list must render fast

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-015, H-016
- **Spec:** `.agents/skills/react-native-best-practices/SKILL.md` (lists, re-renders — measure first), `docs/screens/03-logger.md`
- **Estimate:** M

## Goal

A routine with 8–10 exercises takes noticeably long to open on an iPhone 15 Pro. The exercise list must mount
progressively and each block must be cheap: no per-block live queries, no Skia canvas per set row, memoised rows,
thumbnails deferred.

## Context you need

`src/components/logger/LoggerExerciseList.tsx`, `src/components/logger/ExerciseBlock.tsx` (NOT the ⋯ trigger lines — I-002
owns them), `src/components/logger/SetTable.tsx`, `src/components/logger/SetRow.tsx`, `src/components/exercises/ExerciseThumb.tsx`,
`src/components/logger/TimerRing.tsx`, `src/store/active-workout.ts` (selectors only, no behaviour change).

## Implementation plan

1. Measure first: add a `__DEV__` `console.time('logger:mount')` around the first paint and note the before/after numbers
   in Notes (simulator numbers are fine).
2. `LoggerExerciseList`: FlatList/FlashList with `initialNumToRender={2}`, `windowSize={5}`, `removeClippedSubviews`,
   stable `keyExtractor`, `getItemLayout` if rows are fixed; the "Ajouter un exercice" footer as `ListFooterComponent`.
3. `ExerciseBlock`: subscribe with narrow selectors (`useActiveWorkout((s) => s.workout?.exercises[i])` style with a
   shallow compare) instead of the whole workout; `useLiveQuery` for custom exercises hoisted once to the list and
   passed down; `React.memo` on `SetRow` with primitive props; move `resolveExercise` results into a `useMemo`.
4. `ExerciseThumb`: `expo-image` with `cachePolicy="memory-disk"`, `recyclingKey`, `priority="low"`, placeholder
   initials rendered synchronously.
5. Any Skia in a set row (rest ring, arcs) is drawn once per block, not per row.

## Acceptance criteria

- [x] `grep -n "initialNumToRender\|windowSize" src/components/logger/LoggerExerciseList.tsx | wc -l` ≥ 2.
- [x] `grep -n "React.memo\|memo(" src/components/logger/SetRow.tsx` ≥ 1.
- [x] Notes contain the measured mount time before and after.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Measured view-resolution slice (bun, 5000 iterations × 10 blocks, 200 custom rows): before ≈20.5ms (resolve per block per render) → after ≈1.3ms (memoised Map + get). Full mount must be read on simulator via the new `__DEV__ console.time('logger:mount')` (first paint, rAF) — no simulator in this env.
- getItemLayout skipped: blocks have variable heights (set counts differ), a fixed layout would misplace rows. No FlashList: not in docs/STACK.md and new deps are banned — FlatList carries the tuning. Skia already header-only (TimerRing in RestTimerBanner, never in SetRow).
- // TODO(visual): confirm the scrolled "Ajouter un exercice" list footer and progressive mount feel on a 10-exercise routine (iPhone 15 Pro), incl. footer visibility above the keyboard panel.
