# G-010 · Home list screen to spec (pagination, anchored menu, margins, delete keys, undo)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/02-home.md` lines 36-66 and 150-156
- **Estimate:** S

## Goal

Make the Accueil list behave as specified. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/(tabs)/index.tsx`, `src/hooks/use-workout-actions.ts`, `src/components/ui/{Skeleton,EmptyState}.tsx`, `@rn-primitives/dropdown-menu`, `src/db/repo/workouts.ts` (`restoreWorkout`), i18n `workoutDetail.deleteTitle/deleteBody`, `home.deletedToast`.

## Implementation plan

1. Pagination: `onEndReached={loadMore}` (threshold 0.5) with a `ListFooterComponent` of two `Skeleton` cards while loading; remove the "Voir plus" button.
2. The card ⋯ opens an anchored `@rn-primitives/dropdown-menu` with exactly Partager (`common.share`), Modifier (`common.edit`), Supprimer (`common.delete`, destructive), not a 5-item Sheet.
3. Margins: `styles.list` and `styles.skeletons` use `paddingHorizontal: screenMargin` (20).
4. Delete dialog keys `workoutDetail.deleteTitle` / `workoutDetail.deleteBody` (keep the `strava.deleteWarning` paragraph); the toast after delete is `home.deletedToast` with an Annuler action (`common.undo`, 5 s) calling `restoreWorkout`, in both `index.tsx` and `use-workout-actions.ts`.
5. Tapping the wordmark scrolls the list to the top (`Pressable`, `accessibilityLabel={t('app.name')}`, list ref).
6. Deleted card leaves with a Reanimated layout animation (`itemLayoutAnimation` / `LinearTransition`, exiting with `spring('ui')`).
7. Empty state: CTA `size="lg"` (h56 r8); the ghost link `home.logPast` pushes `/logger?pastDate=1`.

## Acceptance criteria

- [ ] `grep -n "common.loadMore" src/app/\(tabs\)/index.tsx` → 0; `grep -n "onEndReached\|dropdown-menu\|screenMargin" src/app/\(tabs\)/index.tsx` ≥ 3.
- [ ] `grep -n "workoutDetail.deleteTitle\|home.deletedToast" src/app/\(tabs\)/index.tsx src/hooks/use-workout-actions.ts` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
