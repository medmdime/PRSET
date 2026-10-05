# Repository contract (src/db/repo)

Repositories are the only modules that read/write SQLite. **Every function takes the database as
its first argument** (`db: AppDb` from `src/db/types.ts`) so the same code runs in the app
(`import { db } from '@/db/client'`) and in bun tests (`createTestDb()`); repositories never import
`@/db/client` themselves. All writes stamp `updated_at`/`device_id` via `_util.ts`; deletes are
soft. Reads filter `deleted_at IS NULL`. Ticket T-003 implements this file; later tickets add to it
only by extending these modules.

Types: `Workout`, `WorkoutExercise`, `WorkoutSet`, … from `src/db/schema.ts`.
`WorkoutTree = Workout & { exercises: (WorkoutExercise & { sets: WorkoutSet[] })[]; photos: WorkoutPhoto[] }`.
`RoutineTree = Routine & { exercises: (RoutineExercise & { sets: RoutineSet[] })[] }`.

## workouts.ts

| Function | Notes |
|---|---|
| `startWorkout(db, { title, routineId?, startedAt? })` → `Workout` | throws `ActiveWorkoutExistsError` if one is active |
| `getActiveWorkout(db)` → `WorkoutTree \| null` | |
| `getWorkout(db, id)` → `WorkoutTree \| null` | |
| `listWorkouts(db, { limit, before?, routineId?, query? })` → `Workout[]` | newest first, paginated by `startedAt` |
| `lastCompletedWorkout(db)` → `WorkoutTree \| null` | |
| `updateWorkout(db, id, patch)` | title, description, startedAt, endedAt, visibility, notes |
| `addWorkoutExercise(db, workoutId, exerciseId, { position?, supersetGroup?, note?, restSeconds? })` → `WorkoutExercise` | appends by default |
| `replaceWorkoutExercise(db, workoutExerciseId, newExerciseId)` | keeps set targets, clears values (spec 03.3) |
| `removeWorkoutExercise(db, workoutExerciseId)` | soft, cascades to sets |
| `reorderWorkoutExercises(db, workoutId, orderedIds)` | superset groups move as one (caller passes the final order) |
| `setSuperset(db, workoutExerciseIds, group \| null)` | |
| `addSet(db, workoutExerciseId, partial?)` → `WorkoutSet` | duplicates the previous set's values when `partial` omitted (spec 03.3) |
| `updateSet(db, setId, patch)` | weightKg, reps, durationS, distanceM, rpe, setType |
| `completeSet(db, setId, values?, completedAt?)` / `uncompleteSet(db, setId)` | |
| `deleteSet(db, setId)` / `restoreSet(db, setId)` | undo toast (spec 13.3) |
| `previousPerformance(db, exerciseId, { excludeWorkoutId? })` → `WorkoutSet[]` | the sets of the last completed workout containing the exercise, ordered by position |
| `finishWorkout(db, workoutId, { endedAt, title?, description?, visibility?, startedAt?, dropUncompleted?, completeAll? })` → `{ workout, records: RecordHit[] }` | sets status completed, computes `volumeKg/setCount/prCount`, writes `pr_flags`, calls `recomputeRecords` |
| `validateAllSets(db, workoutId, fill?)` → `{ completed, removed }` | "validate all" before the summary: every unvalidated set is completed with its placeholder values (`fill`, by set id); a set with nothing to log is soft-deleted. The workout stays active |
| `abandonWorkout(db, workoutId)` | soft delete of the active workout |
| `deleteWorkout(db, workoutId)` → `string[]` touched exercise ids | soft delete + `recomputeRecords` |
| `restoreWorkout(db, workoutId)` | undo of `deleteWorkout`: resurrects the tree + `recomputeRecords` |
| `workoutCardPreviews(db, workoutIds)` → `Record<workoutId, { exercises: { exerciseId; setCount }[]; exerciseCount; photoUri }>` | home feed: exercise lines (working-set counts) + first photo in one query per table |
| `addWorkoutPhoto(db, workoutId, uri)` / `removeWorkoutPhoto(db, photoId)` | |
| `exerciseHistory(db, exerciseId, { limit, before? })` → `{ workout: Workout; sets: WorkoutSet[] }[]` | for the exercise page |

## routines.ts

`createRoutine(db, { title, note?, folderId? })`, `updateRoutine(db, id, patch)`, `getRoutine(db, id)` → `RoutineTree`,
`listRoutines(db, { includeArchived? })` → `RoutineTree[]` (ordered by folder then position), `duplicateRoutine(db, id)`,
`archiveRoutine`, `unarchiveRoutine`, `deleteRoutine`, `moveRoutine(db, id, folderId | null)`,
`reorderRoutines(db, folderId | null, orderedIds)`, `touchRoutineUsed(db, id)`,
`setRoutineExercises(db, routineId, RoutineExerciseInput[])` (full replace of the exercise/set tree, keeps ids when provided),
`createFolder(db, name)`, `renameFolder`, `deleteFolder(db, id)` (routines move to root), `reorderFolders`,
`routineFromWorkout(db, workoutId, title?)` → `Routine` (spec 03.12),
`routineTargetsDiff(db, routineId, workoutId)` → `{ exerciseId, setIndex, from, to }[]` and
`applyWorkoutToRoutine(db, routineId, workoutId)` (spec 03.10 "Mettre à jour la routine").

## exercises.ts

`createCustomExercise(db, input)`, `updateCustomExercise(db, id, patch)`, `archiveCustomExercise(db, id)`,
`listCustomExercises(db, { includeArchived? })`, `getExercisePrefs(db, exerciseId)`, `setExercisePrefs(db, exerciseId, patch)`
(note / restSeconds / barKg), `usageStats(db)` → `{ frequency: Record<id, number>; recency: Record<id, number> }` (for the
"Fréquents / Récents" sort, spec 05.1).

## records.ts

`recomputeRecords(db, exerciseIds)` (rebuilds `personal_records` and `pr_flags` for those exercises from history using
`domain/records.ts`), `getBests(db, exerciseId, { excludeWorkoutId? })` → `ExerciseBests`, `listRecords(db, { exerciseId?,
kind?, limit? })`, `recentRecords(db, limit)`, `maxRepsOf(db, exerciseId)` → `{ reps; weightKg; workoutId; date } | null`,
`repsByWeightTable(db, exerciseId)` → `{ reps: number; weightKg: number; workoutId; date }[]`
(best weight for 1..12+ reps, spec 05.2 d).

## measurements.ts

`addMeasurement(db, { kind, value, measuredAt?, note?, photoUri? })`, `updateMeasurement`, `deleteMeasurement`,
`listMeasurements(db, kind, { since? })`, `latestByKind(db)` → `Partial<Record<MeasurementKind, BodyMeasurement>>`,
`weightOnDay(db, t)`; photos: `addProgressPhoto(db, { uri, takenAt, pose })` (auto-links `weightKg`), `deleteProgressPhoto`,
`listProgressPhotos(db)`.

## stats.ts (T-054)

`weeklyStats(db, { weeks, weekStart, now? })` → per week `{ key, start, sessions, durationS, volumeKg, reps }`,
`muscleSplit(db, { since })` → `{ group, workingSets }[]` + per-muscle counts, `calendarDays(db, { from, to })` → `{ day, workouts, volumeKg }[]`,
`historyByMonth(db, { limit, before? })` → months with totals, `totals(db)` → `{ workouts, volumeKg, durationS }`.

## imports.ts (T-071)

`recordImport(db, { source, fileName, workoutCount, setCount, mappings })`, `importedWorkoutExists(db, source, startedAt, title)`.

## Additions required by later tickets (implement in T-003 so nothing blocks)

| Function | Module | Needed by |
|---|---|---|
| `insertCompletedWorkout(db, tree: { workout: NewWorkout-like; exercises: { exerciseId; position; supersetGroup?; note?; sets: NewWorkoutSet-like[] }[] })` → `Workout` | workouts.ts | T-071 CSV import (writes finished workouts directly, then `recomputeRecords`) |
| `startWorkoutFromWorkout(db, sourceWorkoutId)` → `WorkoutTree` | workouts.ts | T-024 "Répéter la séance", T-011 "Répéter la dernière séance" (copies exercises + sets as uncompleted values) |
| `replaceWorkoutTree(db, workoutId, tree)` (full replace of exercises/sets, soft-deleting removed rows, keeping ids when provided) | workouts.ts | T-024 edit mode save |
| `listRecords(db, { exerciseId?, kind?, workoutId?, limit? })` — `workoutId` filter | records.ts | T-022 celebration, T-051 detail |
| `measureTypeOf(db, exerciseId)` → `MeasureType` (catalogue → custom → 'weight_reps') | exercises.ts | everything |
