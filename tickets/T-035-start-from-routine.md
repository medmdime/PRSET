# T-035 · Start from routine: targets as placeholders, previous beats target, update proposal

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-011, T-021, T-031
- **Spec:** `specs/04-routines-programmes.md` §4.6, `specs/03-seance-logger.md` §3.4 (PRÉCÉDENT, placeholders), §3.10 step 3 (proposition de mise à jour), `specs/13-maquettes-logger.md` §13.3 (placeholder `#626B7A`-equivalent = `c.t3`, "valider sans rien saisir reprend cette valeur")
- **Board:** Parcours 1: routine card « Démarrer » → logger rows with placeholders → « Mettre à jour Push A ? »
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

Starting a workout from a routine pre-fills everything: exercises in order, supersets, notes,
per-exercise rest, and one empty set per target set. In each row the **REPS placeholder shows the
target** ("8–12" or "8"), the **KG placeholder shows the previous performance** for that set index
when it exists, else the routine's target weight. Validating without typing takes the placeholder
values (the lower bound of a range for reps). After saving, the routine update proposal (T-021)
compares the day's loads with the targets.

## Context you need

- Store action `startFromRoutine(routineId)` in `src/store/active-workout.ts` (a minimal version may
  exist from T-011/T-030). This ticket makes it complete and specifies the placeholder model.
- Set placeholders come from two sources merged in `src/domain/placeholders.ts` (pure, tested):
  `placeholderFor(setIndex, measureType, target: RoutineSet | null, previous: WorkoutSet | null,
  settings) → { weightKg?: number; reps?: number; repsLabel?: string; durationS?: number;
  distanceM?: number; source: 'previous' | 'target' | 'none' }`. Rules:
  - reps: label = target range "8–12" (or "8"); the numeric fallback used on validation = previous
    reps if present **and within the range**, else `targetRepsMin`; without a target → previous.
  - weight: previous weight if present, else `targetWeightKg`, else none.
  - duration / distance: previous, else target.
  - `settings.previousAsPlaceholder === false` → ignore `previous` entirely (spec 09).
- `previousPerformance(db, exerciseId, { excludeWorkoutId })` (repo) gives the sets of the last
  workout containing the exercise; index-align by position (set index 3 of today ↔ set index 3 of
  last time; when last time had fewer sets, reuse its last set).
- SetRow (T-014) already renders placeholders in `c.t3` and fills them on ✓; extend its props to
  accept `repsLabel` (string) so a range renders as "8–12".
- The routine's `restSeconds` per exercise → `workout_exercises.rest_seconds`; `note` → note;
  `supersetGroup` → same groups.
- Update proposal: `routineTargetsDiff` / `applyWorkoutToRoutine` (T-021) — verify that the diff
  uses the **validated** values, ignores warm-ups, and proposes reps changes only when outside the
  target range.
- `touchRoutineUsed(db, routineId)` on start (so "il y a 3 j" and the hub ordering update).

## Implementation plan

1. `src/domain/placeholders.ts` + `placeholders.test.ts` (all rules above, incl. the range check
   and the setting off).
2. `startFromRoutine(routineId)`: `getRoutine` → `startWorkout({ title: routine.title, routineId })`
   → `addWorkoutExercise` for each block (position, supersetGroup, note, restSeconds) → `addSet`
   per target set with `setType` copied and values **empty** (targets are placeholders, never
   values) → store keeps a `targetsBySet: Record<workoutSetId, RoutineSet>` map for the session
   (also persist it in MMKV under `activeWorkout.targets` so a restore keeps the placeholders).
3. SetRow placeholder wiring (T-014 component): compute `placeholderFor(...)` per row from
   `targetsBySet[set.id]` and the cached `previousPerformance` (fetched once per exercise on block
   mount, refreshed when the exercise is replaced).
4. Validation without input (✓ on an empty row): write the placeholder numeric values into the set
   (`completeSet(setId, values)`); the row then shows real values (spec 13.3 "les placeholders
   deviennent valeurs réelles").
5. Verify the update-proposal diff after such a workout: unchanged loads → no sheet; heavier →
   sheet listing only the changed rows.
6. i18n: no new user-facing strings expected beyond `workout.placeholder.range` if a label is
   needed — FR then EN.

## Acceptance criteria

- [x] Starting « Push A » opens the logger with its exercises, supersets, notes and rest values; each target set is an empty row.
- [x] REPS placeholders show "8–12" (range) or "8" (fixed); KG shows the last performance when it exists, else the target weight.
- [x] Tapping ✓ on an untouched row saves weight = placeholder weight and reps = previous reps if within range, else the range minimum; the row turns green with those values.
- [x] With « Valeurs précédentes en placeholder » off, KG/REPS placeholders come from the routine targets only.
- [x] Force-quit during the workout and relaunch: placeholders are still the targets (persisted map).
- [x] After saving with heavier loads, the « Mettre à jour <routine> ? » sheet lists exactly the changed sets; accepting updates the routine targets.
- [x] `placeholderFor` tested; `bun run check` passes.

## Out of scope

- Routine editor (T-031), programs (T-033).
- Progressive-overload suggestions (V2, spec 12).

## Notes (filled by the implementer)

Updated `placeholders.ts` to handle range with previous within range else min, previousAsPlaceholder setting, `repsLabelFor`, updated `SetRow` to show range label, `startFromRoutine` already persists targets, `bun run check` 167 pass.


