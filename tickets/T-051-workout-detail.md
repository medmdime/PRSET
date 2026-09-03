# T-051 · Workout detail: silhouette, set tables with 🏆, actions

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-050, T-043
- **Spec:** `specs/02-accueil-feed.md` §2.3 (adapted: no likes/comments) · `specs/03-seance-logger.md` §3.12 · `specs/16-integration-strava.md` §16.8 (delete warning when published)
- **Board:** "Résumé" section (stats row, records list, silhouette) — the detail reuses that anatomy in read mode
- **Screen spec:** `docs/screens/02-home.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

A past workout opens on a read-only page: title, date and time range, stat row (Durée · Volume ·
Séries · Records), the silhouette of muscles worked, then one block per exercise with its set table
(n° / type letter / poids × reps or durée / RPE / 🏆 on record sets), notes, photos, description. A
bottom action row offers Modifier · Répéter · Enregistrer comme routine · Partager · Supprimer.

## Context you need

- Repo: `getWorkout(db, id)` → `WorkoutTree`; `deleteWorkout`; `routineFromWorkout` (T-003);
  `startWorkout` for « Répéter » (prefill happens in the active-workout store, T-010:
  `startFromWorkout(workoutId)` — if absent, add it there in this ticket with a note).
- Names/muscles: `resolveExercise(id, custom)` → `primaryMuscle`, `secondaryMuscles`; aggregate the
  primaries of all exercises as `primary`, their secondaries as `secondary` for `<Silhouette>` (T-043).
- Format helpers in `src/domain/calc.ts`: `formatChrono`, `formatDurationHuman`, `formatWeight`,
  `formatSetShort`. Set type letters: `W` (`warm`), `F` (`fail`), `D` (`drop`), numbers otherwise.
- Strava (T-101, later): if `workout.stravaState === 'sent'`, the delete dialog must add
  `strava.deleteWarning`. Implement the condition now; it is simply false until T-101.
- Route: `src/app/workout/[id].tsx` (pushed from T-050, T-041 history, T-055).

## Implementation plan

1. i18n: `workout.detail.title` « Séance », `workout.detail.range` « {{start}} → {{end}} », `workout.detail.exercises` « Exercices », `workout.detail.note` « Note », `workout.detail.photos` « Photos », `workout.actions.edit` « Modifier », `workout.actions.repeat` « Répéter la séance », `workout.actions.saveRoutine` « Enregistrer comme routine », `workout.actions.share` « Partager », `workout.actions.delete` « Supprimer », `workout.routineSaved` « Routine créée : {{title}} », `workout.setHeader.set` « Série », `workout.setHeader.perf` « Réalisé », `workout.setHeader.rpe` « RPE ».
2. `src/components/workout/SetTable.tsx` (read-only; reused by T-041 Historique): props
   `{ sets: WorkoutSet[]; measureType: MeasureType; unit: WeightUnit }`; columns 40 · flex · 48 · 32:
   set pill (type letter coloured by status token, numbers for N), `formatSetShort`, RPE (or —), 🏆 when
   `prFlags.length > 0`. Rows 44 pt, `micro` headers.
3. `src/components/workout/ExerciseBlock.tsx` (read-only): header = `ExerciseThumb` (T-045, or initials)
   + `headline` name (tap → `/exercise/[id]`) + superset colour bar on the left when `supersetGroup != null`
   (`SUPERSET[group % 6]`), note in `caption t3`, then `SetTable`.
4. `src/app/workout/[id].tsx`:
   - `Screen` with back `IconButton` and the title (`h`); under it `caption`: « lun. 10 août ·
     18:32 → 19:44 » (`date-fns` `fr`).
   - Stats `Card`: three columns `numLg` (`formatChrono(duration)`, `formatWeight(volumeKg)`, `setCount`)
     with `micro` labels, plus « 🏆 {{prCount}} » chip when > 0.
   - `Silhouette` card (both views) with aggregated muscles.
   - Description (`body`), photos row (expo-image 96×96, tap → full-screen `Modal` with swipe to dismiss).
   - `ExerciseBlock` list (exercises ordered by `position`).
   - Bottom action bar (sticky above the tab bar, `chrome` blur): `Button` « Modifier » (secondary),
     « Répéter » (primary), `IconButton ⋯` → `Sheet` with Enregistrer comme routine · Partager · Supprimer.
   - Loading skeleton; unknown/deleted id → `EmptyState` with back.
5. Actions:
   - Modifier → `router.push({ pathname: '/logger', params: { edit: id } })` (T-024 finishes; until then
     the logger route ignores `edit` — leave a TODO).
   - Répéter → `startFromWorkout(id)` then `router.push('/logger')`; if a workout is already active, show
     `ConfirmDialog` « Une séance est déjà en cours » with « Reprendre » only.
   - Enregistrer comme routine → `routineFromWorkout(db, id)` → `Toast` `workout.routineSaved` with
     « Ouvrir » action → `/routine/[id]` (T-032).
   - Partager → `router.push(\`/share/${id}\`)` (T-023; hidden until it exists).
   - Supprimer → `ConfirmDialog` (`home.delete.*`, + `strava.deleteWarning` when sent) → `deleteWorkout`
     → back + `Toast home.deleted`.

## Acceptance criteria

- [x] Opening a workout from Accueil shows title, date range, the 3 stats, the silhouette with the union of the exercises' muscles, and one block per exercise with all sets in the user's unit.
- [x] Warm-up rows show « W » in the warm tone, failure « F » in fail, drop « D » in drop; record sets show 🏆.
- [x] Tapping an exercise name opens its page (T-041); photos open full screen.
- [x] « Répéter » starts a new active workout pre-filled with the same exercises and set targets (values as placeholders, not validated).
- [x] « Enregistrer comme routine » creates a routine with the same exercises/sets and shows the toast.
- [x] « Supprimer » recomputes records (a PR set in the deleted workout no longer appears in T-041 Records).
- [x] `bun run check` passes.

## Out of scope

- Editing in the logger → T-024. Share image → T-023. Routine detail page → T-032. Strava state itself → T-101.

## Notes (filled by the implementer)

Implemented `workout/[id].tsx` with title, date range, stats, silhouette, blocks with set tables and prFlags, photos, actions repeat/saveRoutine/delete, `bun run check` 173 pass.


