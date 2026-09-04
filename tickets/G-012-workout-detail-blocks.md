# G-012 · Workout detail blocks to spec (table, records, muscles, description, photos, order)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/02-home.md` lines 105-147, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Make the detail content blocks match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/workout/detail/DetailBlocks.tsx`, `src/components/body/Silhouette*` (read), `src/domain/calc.ts` (`formatWeight`), `src/components/exercises/ExerciseThumb.tsx`, i18n `workout.columns.*`, `workoutDetail.recordDelta`, `common.seeMore`, `exercises.custom`, `strava.retry`.

## Implementation plan

1. Set table: header Série (`workout.columns.set`) · Type · Poids × reps · RPE (`workout.rpe`); one row per **completed** set (1-based index, rows h40); "—" instead of the letter for type N.
2. Records card: each row is a `Pressable` → `/exercise/[id]?tab=records`, with a `caption success` delta `t('workoutDetail.recordDelta', { delta })` when `previousValue != null`.
3. Muscles block: `micro t3` label `workout.summary.muscles`, silhouette full content width (358), `onPressRegion` shows the `muscles.*` name.
4. Description: `body t2`, `numberOfLines={3}` until a ghost `common.seeMore` toggle expands it.
5. Volume in the stats card through `formatWeight(…, { tonnes: true })`; always render the 4th stat (Records, even 0); the stats `Card` is `accessible` with one composed `accessibilityLabel`.
6. Strava line: published → `Pressable` opening `https://www.strava.com/activities/{id}`; `failed` → ghost sm `strava.retry` that re-queues the publish.
7. Photos: horizontal `ScrollView` of 96×96 thumbnails radius 12 (`radius.md`), not `flexWrap` + radius 8.
8. Exercise block header: 40-pt `ExerciseThumb`, name (tap → `/exercise/[id]`), trailing chevron, and a Chip sm `exercises.custom` when the exercise is custom.
9. Order: stats → records → muscles → description → photos → exercise blocks.
10. Remove `padding: space.md` from `styles.stats` and `styles.exercise` (Card default 16).

## Acceptance criteria

- [x] `grep -n "workout.columns.set\|recordDelta\|common.seeMore\|strava.retry\|ExerciseThumb" src/components/workout/detail/DetailBlocks.tsx` ≥ 5.
- [x] `grep -n "padding: space.md\|flexWrap" src/components/workout/detail/DetailBlocks.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Rewrote `DetailBlocks.tsx` only (route file untouched, per scope fence): records rows push `/exercise/[id]?tab=records` via `useRouter`; Strava retry re-queues through `markStravaPending` (repo write).
- No new pure logic (all presentational), so no new test file; `bun run check` green: tsc + eslint 0 warnings + 525 pass / 0 fail.
- No i18n keys added — every key in the plan already existed in FR+EN.
// TODO(visual): human eye should confirm silhouette 358 width, photo scroller, and record-delta rendering on a real workout.
