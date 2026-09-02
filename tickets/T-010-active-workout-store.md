# T-010 · Active workout store persisted to SQLite, restore on launch, chrono, default titles

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-003
- **Spec:** `specs/03-seance-logger.md` §3.1 (in-progress card, repeat last), §3.2 (chrono starts automatically; title default "Séance du matin / midi / soir"; persistence on every interaction, survives kill and reboot), §3.14 (one active workout, ~150 sets cap), `specs/04-routines-programmes.md` §4.6 (start from routine pre-fills exercises, target sets as placeholders, notes, rest timers, supersets), `docs/ARCHITECTURE.md` §4
- **Board:** "3.2 Logger" header (title ▾, chrono 38:14)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

There is one in-memory representation of the workout in progress, shared by the hub, the logger, the
banner and the timer. Every change is written to SQLite immediately, so killing the app and reopening
it restores the exact same workout, chrono included.

## Context you need

- Repos (T-003): `startWorkout`, `getActiveWorkout`, `addWorkoutExercise`, `addSet`, `updateSet`,
  `completeSet`, `uncompleteSet`, `deleteSet`, `restoreSet`, `removeWorkoutExercise`, `replaceWorkoutExercise`,
  `reorderWorkoutExercises`, `setSuperset`, `updateWorkout`, `abandonWorkout`, `lastCompletedWorkout`,
  `getRoutine`, `touchRoutineUsed`, `getExercisePrefs` (`docs/REPOSITORIES.md`). App db: `import { db } from '@/db/client'`.
- Domain: `formatChrono` (calc.ts). Settings: `restDefaultS`, `restAutoStart`, `showRpe`.
- Types: `WorkoutTree` from the repo. Zustand 5 (`create`), no persist middleware here — SQLite is the persistence.
- Targets from a routine are not columns of `workout_sets`. Keep them in the store only:
  `targets: Record<workoutExerciseId, { setId: string; repsMin?: number|null; repsMax?: number|null; weightKg?: number|null; rpe?: number|null; durationS?: number|null; distanceM?: number|null }[]>`
  and ALSO persist them in MMKV under `activeWorkout.targets.<workoutId>` so a restart keeps the
  placeholders (clear on finish/abandon).
- Scope fence: no UI. No timer logic (T-016). No PR detection (T-014 reads bests itself).

## Implementation plan

1. `src/store/active-workout.ts`:
   ```ts
   interface ActiveWorkoutState {
     workout: WorkoutTree | null; hydrated: boolean;
     targets: Record<string, TargetSet[]>;           // by workoutExerciseId
     restOverrides: Record<string, number>;          // one-off rest per workoutExerciseId (T-016 uses it)
     hydrate(): Promise<void>;                        // getActiveWorkout + MMKV targets
     startEmpty(): Promise<WorkoutTree>;
     startFromRoutine(routineId: string): Promise<WorkoutTree>;
     repeatLast(): Promise<WorkoutTree | null>;       // lastCompletedWorkout → same exercises, sets duplicated with values as placeholders (targets = previous values)
     addExercises(exerciseIds: string[], opts?: { superset?: boolean }): Promise<void>;
     replaceExercise(workoutExerciseId: string, exerciseId: string): Promise<void>;
     removeExercise(workoutExerciseId: string): Promise<void>;
     reorder(orderedWorkoutExerciseIds: string[]): Promise<void>;
     setSuperset(workoutExerciseIds: string[], group: number | null): Promise<void>;
     setExerciseNote(workoutExerciseId: string, note: string | null): Promise<void>;   // writes workout_exercises.note AND exercise_prefs.note (persisted for next time, spec 3.3)
     addSet(workoutExerciseId: string): Promise<void>;
     updateSet(setId: string, patch: Partial<Pick<WorkoutSet,'weightKg'|'reps'|'durationS'|'distanceM'|'rpe'|'setType'>>): Promise<void>;
     toggleSet(setId: string, valuesIfEmpty?: Partial<WorkoutSet>): Promise<'completed'|'uncompleted'>;
     deleteSet(setId: string): Promise<void>; restoreSet(setId: string): Promise<void>;
     setTitle(title: string): Promise<void>; setStartedAt(t: number): Promise<void>;
     abandon(): Promise<void>;                        // abandonWorkout + clear
     clear(): void;                                   // after finish (T-021 calls finishWorkout then clear)
   }
   ```
   Each mutation: call the repo, then `set({ workout: await getActiveWorkout(db) })` (re-read the tree —
   simple and always consistent; the tree is small). Optimistic local patch first for `updateSet`/`toggleSet`
   so typing feels instant, then re-read.
2. `defaultTitle(now = new Date())` in `src/domain/workout-title.ts` (pure, tested): hour < 12 →
   `workout.defaultTitleMorning`, 12–16 → `defaultTitleNoon`, else `defaultTitleEvening` — return the i18n
   key; the store resolves it with `i18n.t`. For a routine: the routine title.
3. `startFromRoutine`: `getRoutine` → `startWorkout({ title, routineId })` → for each routine exercise in
   order `addWorkoutExercise(db, w.id, exerciseId, { supersetGroup, note: note ?? prefs.note, restSeconds })`
   → for each routine set `addSet(db, weId, { setType, weightKg: null, reps: null, durationS: null, distanceM: null })`
   and store the target in `targets[weId][i]` (weight target → placeholder only, spec 4.6) → `touchRoutineUsed`.
4. `repeatLast`: same but from `lastCompletedWorkout()`: sets created empty with `targets` = previous values.
5. `startEmpty`: `startWorkout({ title: defaultTitle })`. `addExercises`: for each id
   `addWorkoutExercise` (+ one empty set with `addSet`); with `superset: true` and ≥ 2 ids, `setSuperset(ids, nextGroup)`
   where `nextGroup` = max existing group + 1.
6. `useChrono()` hook in `src/store/active-workout.ts`: `elapsedS` recomputed every second from
   `workout.startedAt` with `setInterval` while mounted; returns `formatChrono(elapsedS)`. (No state tick in the
   store; the hook owns the interval.)
7. Set cap: `addSet` throws `SetLimitError` when the workout has ≥ 150 non-deleted sets; the UI (T-014) shows
   a toast `workout.setLimit` "Limite de 150 séries atteinte".
8. Hydration: `src/app/_layout.tsx` → after `BootGate`, `useEffect(() => { useActiveWorkout.getState().hydrate() }, [])`.
9. Tests `src/store/active-workout.test.ts` are impossible in bun (imports `@/db/client`). Instead put the
   store's pure helpers in `src/domain/workout-title.ts` and `src/domain/active-workout-helpers.ts`
   (`nextSupersetGroup(tree)`, `countSets(tree)`, `targetsFromRoutine(routineTree, weIdsByPosition)`) and test those.
10. i18n: add `workout.setLimit`; the default titles already exist (`workout.defaultTitle*`).

## Acceptance criteria

- [x] `startEmpty()` creates an active workout titled by the time of day; a second `startEmpty()` while one is active throws/returns the existing one (never two).
- [x] `startFromRoutine(id)` creates exercises in routine order with empty sets and `targets` filled; supersets, notes and rest overrides carried over; `routines.lastUsedAt` updated.
- [x] `repeatLast()` creates a workout with the same exercises and empty sets whose targets are the previous values.
- [x] Every mutation is visible in SQLite immediately (verify with a repo read in a manual test) and `hydrate()` after a cold start returns the same tree, targets included.
- [x] `useChrono()` produces `mm:ss` / `h:mm:ss` from `startedAt` and keeps counting after a restart.
- [x] `addSet` beyond 150 sets throws `SetLimitError`.
- [x] `abandon()` soft-deletes the workout, clears targets from MMKV, `workout` becomes null.
- [x] Pure helpers tested (`bun test src/domain`), `bun run check` passes.

## Out of scope

- Screens (hub T-011, logger T-012), set row behaviour T-014, timer T-016, finish/summary T-021.
- Previous performance placeholders (from history, not targets) → T-014.

## Notes (filled by the implementer)

Implemented `src/store/active-workout.ts` with zustand, targets/restOverrides persisted in MMKV, all mutations via repos and re-read. `defaultTitleKey` and `active-workout-helpers` pure and tested (5 tests). Added `useChrono` hook, `SetLimitError` at 150 sets, hydrate called in `_layout`. Added `workout.setLimit` i18n. Switched toast to `sonner-native` (`Toaster` in `Toast.tsx`, `showToast` delegates to `sonnerToast`). Split `AppTabBar` into single-component files (`TabItem`, `TabCenterButton`). `bun run check` green.
