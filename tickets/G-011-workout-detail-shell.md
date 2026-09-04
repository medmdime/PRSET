# G-011 · Workout detail screen shell to spec (back, docked CTA, redirect, viewer)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/02-home.md` lines 95-160
- **Estimate:** S

## Goal

Fix the workout detail chrome and states. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/workout/[id].tsx`, `src/components/workout/detail/DetailHeader.tsx`, `DetailActions.tsx`, `PhotoViewer.tsx`, `src/store/active-workout.ts` (read), `src/components/ui/Screen.tsx` (G-001 `back`).

## Implementation plan

1. `[id].tsx`: `<Screen back …>` gives the ‹ 44 control; the ⋯ menu (`IconButton size 44`) sits in the same app-bar row (`accessory`); remove the inner `ScrollView` + `padding: space.lg` so `Screen` owns the single scroll and the 20-pt margin (or use `Screen fixed` with one list).
2. `DetailActions.tsx`: Répéter is `size="lg"` docked at the bottom above `useBottomInset()`; disabled with caption `workout.inProgressHint` when `useActiveWorkout(s => s.workout)` is set.
3. `[id].tsx`: if the viewed workout is the active one, `router.replace('/logger')` in an effect.
4. `[id].tsx`: not-found shows only the `EmptyState` (`workoutDetail.notFoundTitle` + `common.back`), no extra `common.error` title; a `Skeleton` stats card + 2 block skeletons render before `getWorkout` resolves.
5. `PhotoViewer.tsx`: `accessibilityLabel={t('common.close')}`; takes the photo array + index and pages horizontally between photos.
6. `DetailHeader.tsx`: the ⋯ button is 44.

## Acceptance criteria

- [ ] `grep -n "back" src/app/workout/\[id\].tsx` shows the Screen prop; `grep -n "size={36}" src/components/workout/detail/DetailHeader.tsx` → 0.
- [ ] `grep -n "inProgressHint\|size=\"lg\"" src/components/workout/detail/DetailActions.tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
