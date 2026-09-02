# T-003 · Repositories for every aggregate + `recomputeRecords`, tested on bun:sqlite

- **Status:** done
- **Epic:** E0 Base
- **Depends on:** —
- **Spec:** `docs/REPOSITORIES.md` (the contract — implement it verbatim), `specs/03-seance-logger.md` §3.3 (add set duplicates previous), §3.10, §3.12, §3.13 (formulas), §3.14 (one active workout), `specs/04-routines-programmes.md` §4.2, §4.6, `specs/05-exercices.md` §5.2 d, §5.3 (archive), `specs/07-mesures-photos.md` §7.2, §7.4
- **Board:** —
- **Estimate:** L

## Goal

All data access exists as typed, tested functions. Every later ticket calls `startWorkout`,
`completeSet`, `finishWorkout`, `getBests`, `listRoutines`, … and never writes SQL. Personal records
are correct after any save, edit, delete or import because `recomputeRecords` rebuilds them from
history.

## Context you need

- Read `src/db/schema.ts` (all tables + sync quartet), `src/db/repo/_util.ts` (`stampCreate/Update/Delete`,
  `notDeleted`), `src/db/types.ts` (`AppDb`), `src/db/test-db.ts` (`createTestDb()` = bun:sqlite with
  the real migrations), `src/domain/records.ts` (`buildBests`, `detectRecords`, `finalRecords`,
  `recordSetIndices`, `weightKey`), `src/domain/calc.ts` (`isWorkingSet`, `setVolumeKg`, `epley1RM`),
  `src/lib/ids.ts` (`newId`, `now`), `src/catalog/index.ts` (`getCatalogExercise` for measure type).
- **Every function takes `db: AppDb` first** and never imports `@/db/client` (bun cannot load
  expo-sqlite). Drizzle sync API: `db.select().from(t).where(...).all()/.get()`, `db.insert(t).values().run()`,
  `db.update(t).set().where().run()`, `db.transaction((tx) => …)` is available on `BaseSQLiteDatabase`.
- Measure type of an exercise id: catalogue (`getCatalogExercise(id)?.t`) else custom row
  (`exercises.measureType`) else `'weight_reps'`. Put this in `src/db/repo/exercises.ts › measureTypeOf(db, id)`.
- No RN imports anywhere in `src/db/repo/**` (tests run in bun).

## Implementation plan

1. `src/db/repo/workouts.ts` — implement every function in `docs/REPOSITORIES.md › workouts.ts`.
   - `startWorkout`: throw `class ActiveWorkoutExistsError extends Error` when `getActiveWorkout` is not null;
     insert `{ id: newId(), title, routineId, startedAt: startedAt ?? now(), status: 'active', ...stampCreate() }`.
   - `getWorkout`/`getActiveWorkout`: assemble `WorkoutTree` with 3 queries (exercises by position,
     sets by position, photos), all filtered `notDeleted`.
   - `addSet` without `partial`: copy `setType`(N unless previous is W→N), `weightKg`, `reps`, `durationS`,
     `distanceM` from the last non-deleted set of the exercise, `completed:false`.
   - `previousPerformance`: last **completed** non-deleted workout (`status='completed'`, `id != excludeWorkoutId`)
     that has a non-deleted `workout_exercises` row for `exerciseId`, ordered by `startedAt desc`; return its
     sets ordered by position (all set types, so warm-ups line up with warm-ups by index).
   - `finishWorkout`: in a transaction — if `completeAll` mark every uncompleted set completed; if
     `dropUncompleted` soft-delete uncompleted sets; apply patch; for each exercise compute
     `detectRecords(sets, measureType, getBests(db, exerciseId, { excludeWorkoutId: workoutId }))`, write
     `prFlags` on the sets (`recordSetIndices` + kinds per set), set `status='completed'`, `endedAt`,
     `volumeKg` (sum `setVolumeKg`), `setCount` (working sets), `prCount` (`finalRecords(hits).length`);
     then `recomputeRecords(db, exerciseIds)`; return `{ workout, records: finalRecords(allHits) }`
     (records carry `exerciseId` — extend `RecordHit` locally with `& { exerciseId: string }`).
   - `deleteWorkout`: soft delete workout + children, then `recomputeRecords` for its exercise ids; return them.
   - `exerciseHistory`: completed workouts containing the exercise, newest first, with their sets.
2. `src/db/repo/routines.ts` — all functions of the contract. `setRoutineExercises(db, routineId, inputs)`
   where `RoutineExerciseInput = { id?: string; exerciseId; position; supersetGroup?; restSeconds?; note?; sets: { id?; position; setType; targetRepsMin?; targetRepsMax?; targetWeightKg?; targetRpe?; targetDurationS?; targetDistanceM? }[] }`:
   soft-delete rows whose id is absent from the input, update existing, insert new.
   `routineTargetsDiff`: for each routine exercise matched by `exerciseId` and set index, compare
   `targetWeightKg` vs the workout set's `weightKg` (completed working sets only); also reps if the routine
   target is fixed (`min === max`). `applyWorkoutToRoutine` writes those values (spec 03.10).
   `routineFromWorkout`: title = workout title, one routine exercise per workout exercise, sets = the
   workout sets as fixed targets (weight + reps), keeps supersets, notes and rest overrides.
3. `src/db/repo/exercises.ts` — contract + `measureTypeOf(db, id)`. `usageStats`: frequency = number of
   completed workouts containing the exercise (last 180 days), recency = max `startedAt`.
4. `src/db/repo/records.ts` — `recomputeRecords(db, exerciseIds)`: for each id, load all completed
   non-deleted workouts containing it ordered by `startedAt asc`; fold with an empty `ExerciseBests`,
   calling `detectRecords` per workout with the running bests, collecting `finalRecords` per workout as rows
   `{ id, exerciseId, kind, weightKg, value, previousValue, workoutId, workoutSetId, achievedAt: workout.startedAt }`;
   then (transaction) hard-delete `personal_records` for those exercise ids (derived table — the only
   hard delete allowed) and insert the new rows; also rewrite `pr_flags` on the sets of those workouts.
   `getBests(db, exerciseId, { excludeWorkoutId })` = `buildBests(history)` over completed workouts.
   `repsByWeightTable`: from working sets, for reps 1..12 the max `weightKg` with its workout id and date;
   also a `13+` bucket.
5. `src/db/repo/measurements.ts` — contract. `addProgressPhoto` links `weightKg` = `weightOnDay(db, takenAt)`
   (a `weight` measurement on the same local day, `dayKey` from `src/domain/streak.ts`).
6. `src/db/repo/stats.ts` — export the function signatures from the contract with `throw new Error('T-054')`
   bodies EXCEPT `totals(db)` (implement: count completed workouts, sum volume, sum duration).
7. `src/db/repo/imports.ts` — implement both functions (they are tiny).
8. `src/db/repo/index.ts` — `export * as workoutsRepo from './workouts'` etc. Add a header comment showing
   reactive reads in components:
   ```ts
   import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
   const { data } = useLiveQuery(db.select().from(routines).where(isNull(routines.deletedAt)));
   ```
   (`useLiveQuery` requires `enableChangeListener: true` — already set in `src/db/client.ts`).
9. Tests (bun, `src/db/repo/*.test.ts`, each creating a fresh `createTestDb()`):
   - workouts: start → second start throws; add exercise/sets; `addSet` duplicates previous values; complete;
     `previousPerformance` returns the last completed workout's sets and ignores the active one; `finishWorkout`
     computes volume (warm-ups excluded), setCount, prCount and writes `prFlags`; `deleteWorkout` recomputes
     records (a PR from the deleted workout disappears; the previous best is restored).
   - routines: create/tree/setRoutineExercises replace semantics; `routineTargetsDiff` + `applyWorkoutToRoutine`
     (80 → 82.5); `routineFromWorkout`; `deleteFolder` moves routines to root.
   - exercises: custom create/archive hidden from list but `measureTypeOf` still resolves; `usageStats`.
   - records: 3 workouts of increasing loads → `listRecords` shows the latest with `previousValue`;
     `repsByWeightTable` picks the best weight per reps tier; `getBests` excludes the given workout.
   - measurements: photo auto-links same-day weight.
10. Update `docs/REPOSITORIES.md` only if a signature had to change (say why in Notes).

## Acceptance criteria

- [x] Every function of `docs/REPOSITORIES.md` exists with the given name and argument order (`db` first).
- [x] No file under `src/db/repo/` imports `@/db/client`, `react`, `react-native` or `expo-*`.
- [x] All writes use `stampCreate/stampUpdate/stampDelete`; the only hard delete is `personal_records` in `recomputeRecords`.
- [x] `finishWorkout` on a workout with W 40×10, N 80×8, N 80×8 (first ever) → `volumeKg = 1280`, `setCount = 2`,
       records for max_weight, e1rm, reps_at_weight(80), session_volume; `prFlags` set on the first N set.
- [x] Deleting that workout removes those records; re-running `recomputeRecords` is idempotent.
- [x] `startWorkout` twice throws `ActiveWorkoutExistsError`; after `abandonWorkout` it works again.
- [x] `previousPerformance` never returns sets from the active workout.
- [x] ≥ 25 tests across the five modules, `bun test src/db` green, `bun run check` passes.

## Out of scope

- Reactive hooks/selectors per screen → each screen ticket.
- `stats.ts` real implementation → T-054. CSV import logic → T-071. Sync apply → T-081.

## Notes (filled by the implementer)

Implemented all 7 repo modules with typed Drizzle sync API and bun:sqlite tests (39 tests, total 96). `finishWorkout` correctly excludes warm-ups from volume/setCount and writes prFlags via `detectRecords` then `recomputeRecords` ensures derived table stays consistent. Fixed `src/lib/mmkv.ts`/`device.ts` to use in-memory fallback in bun test env (avoids RN Flow parse error). `recomputeRecords` hard-deletes only `personal_records` and rewrites `pr_flags` idempotently. No RN/expo imports in repo. `bun run check` green.

// TODO(visual): none – pure data layer.
