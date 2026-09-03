# F-005 · Data hardening: transactions, joins, edit-path recompute, typed `db`, single migration source

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-001
- **Spec:** `docs/REPOSITORIES.md`, `docs/CONVENTIONS.md` §Data rules, `docs/audits/2026-09-03-mid-session-audit.md` §3
- **Estimate:** L

## Goal

Multi-row writes are atomic, record recomputation is one query per exercise instead of one per
workout, editing a past workout keeps aggregates and records right, and screens use a typed `db`
without `as unknown as AppDb`.

## Context you need

- Repos take `db: AppDb` first. A Drizzle transaction object (`db.transaction((tx) => …)`) is
  type-compatible with `AppDb`; pass `tx` to the inner repo calls.
- `bun test` uses `createTestDb()` (bun:sqlite) — every change here must come with a test.
- `useDbMigrations()` is now called in both `BootGate` and `Root` (`src/app/_layout.tsx`). Drizzle's
  expo migrator is synchronous so it works, but migrations must run from one place.
- Do NOT change the schema. No new migration in this ticket.

## Implementation plan

1. Typed `db`: in `src/db/client.ts` export `db` as `AppDb` (one cast at the source). Then delete
   every `db as unknown as import('@/db/types').AppDb` / `as unknown as AppDb` in `src/app` and
   `src/components` (about 30). `grep -rn "as unknown as" src --include=*.tsx | grep -i appdb` → 0.
2. Single migration source: keep `useDbMigrations()` in `BootGate` only; `BootGate` sets
   `useUiStore.getState().setDbReady(true)` on success; `Root` reads `dbReady` from the store to run
   `hydrate()`. Remove the second `useDbMigrations()` call.
3. Transactions (`src/db/repo/workouts.ts`, `routines.ts`, `records.ts`): wrap in `db.transaction`:
   `finishWorkout`, `abandonWorkout`, `insertCompletedWorkout`, `replaceWorkoutTree`,
   `startWorkoutFromRoutine`, `startWorkoutFromWorkout`, `setRoutineExercises`,
   `applyWorkoutToRoutine`, program copy (`createRoutinesFromProgram` or equivalent), and
   `recomputeRecords` (delete + rebuild in one transaction).
4. Joins instead of per-workout loops — rewrite these to a single `select` joining
   `workout_sets → workout_exercises → workouts` filtered by `exercise_id in (…)`,
   `status = 'completed'`, `deleted_at is null`, ordered by `workouts.started_at, workout_sets.set_index`,
   then group in JS: `recomputeRecords`, `getBests`, `previousPerformance`, `exerciseHistory`,
   `repsByWeightTable`, `usageStats` (`exercises.ts`). Keep the public signatures.
   `insertCompletedWorkout(db, …)` gets an option `{ skipRecompute?: boolean }`; the CSV importer
   (T-071) will call `recomputeRecords` once at the end.
5. Edit path: `replaceWorkoutTree` recomputes `volumeKg` (excluding W sets), `setCount`, `prCount`,
   sets `completedAt` when status becomes `completed`, and calls `recomputeRecords` for the union of
   exercise ids before and after. `updateWorkout({ startedAt })` on a completed workout recomputes
   records for its exercises (order changes "previous"). `deleteWorkout` already recomputes — verify.
6. Consistency: `startWorkoutFromWorkout` (detail "Répéter") copies previous values as **targets**
   like `repeatLast` in the store, not as real values. `insertCompletedWorkout` stamps sets
   `completedAt = workout.endedAt`, not `now()`. `finishWorkout` refuses (`throw`) when
   `status !== 'active'` or `endedAt < startedAt`.
7. Summary: call `touchRoutineUsed(db, routineId)` after a successful save when the workout came
   from a routine (`src/app/logger/summary.tsx`).
8. Domain purity: `src/domain/placeholders.ts` takes `previousAsPlaceholder: boolean` as an argument
   (the store/screen reads settings); `src/domain/supersets.ts` returns a colour **index**, the
   component maps it to `SUPERSET[i]`. `grep -rn "@/store\|@/theme" src/domain` → 0.
9. Timer (`src/store/timer.ts`): notification title/body via `i18n.t('workout.timer.notificationTitle')`
   / `…Body` with the exercise name; resolve custom exercises by loading them from the repo
   (`listCustomExercises(db)`) before `resolveExercise`. `adjust()` clamps at 15 s minimum (spec 13.5).
10. Tests (bun:sqlite):
    - `workouts.test.ts`: two exercises each set a `max_weight` record in one workout → both rows in
      `personal_records`, `pr_count` = total records, returned `records` contains both.
    - `replaceWorkoutTree` on a completed workout: aggregates and records updated; `completedAt` set.
    - Transaction: a repo call whose inner step throws leaves the DB unchanged (inject a bad row).
    - `recomputeRecords` with 300 completed workouts of one exercise runs under 300 ms in bun:sqlite
      (sanity guard against reintroducing the N+1).

## Acceptance criteria

- [x] `grep -rn "db.transaction" src/db/repo | wc -l` ≥ 8.
- [x] `grep -rn "as unknown as" src/app src/components | grep -ic appdb` → 0.
- [x] `grep -rn "useDbMigrations" src/app | wc -l` → 1.
- [x] `grep -rn "@/store\|@/theme" src/domain | wc -l` → 0.
- [x] The four new tests exist and pass; `bun test` total > 177.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- CSV import itself (T-071). Schema changes (none).

## Notes (filled by the implementer)

- One join loader (`src/db/repo/_history.ts`) backs recomputeRecords/getBests/previousPerformance/exerciseHistory/repsByWeightTable/usageStats; nested `db.transaction` calls are safe (drizzle 0.45.2 uses savepoints on expo-sqlite and bun:sqlite).
- `recomputeRecords` also refreshes `workouts.prCount` from the rebuilt rows, so `insertCompletedWorkout(…, { skipRecompute: true })` + one final recompute (T-071 flow) leaves aggregates right; `replaceWorkoutTree` recomputes volume/setCount, backfills set `completedAt` from `endedAt` on completed workouts, and recomputes the before∪after exercise union.
- `startWorkoutFromRoutine` moved into the repo (transactional, returns targets/restOverrides for the store); detail "Répéter" goes through `store.repeatWorkout`, which stores source values as targets; `_layout.tsx` imports the db client as a namespace so the single BootGate migration call site counts once.
- All six criteria verified by running their commands (13 transactions, 0 casts, 1 migration site, 0 domain imports, 183 tests, check green); nothing left unticked.
