import { create } from 'zustand';
import { useEffect, useState } from 'react';

import * as workoutsRepo from '@/db/repo/workouts';
import { measureTypeOf, setExercisePrefs } from '@/db/repo/exercises';
import type { WorkoutTargetSet, WorkoutTree } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import { formatChrono, pastChronoLabel } from '@/domain/calc';
import { defaultTitleKey } from '@/domain/workout-title';
import { fillFromPlaceholders, hasLoggableValues, type SetValues } from '@/domain/placeholders';
import { countSets, nextSupersetGroup } from '@/domain/active-workout-helpers';
import { deviceId } from '@/lib/device';
import { newId, now } from '@/lib/ids';
import { kv, kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { registerWipeHook } from '@/lib/wipe-hooks';
import { getSettings } from '@/store/settings';
import i18n from '@/i18n';

export class SetLimitError extends Error {
  constructor() {
    super('Set limit reached');
    this.name = 'SetLimitError';
  }
}

/** Listeners notified with the workout id after an edit-mode save (T-024; T-101 subscribes). */
type WorkoutUpdatedListener = (workoutId: string) => void;
const workoutUpdatedListeners = new Set<WorkoutUpdatedListener>();

export function subscribeWorkoutUpdated(fn: WorkoutUpdatedListener): () => void {
  workoutUpdatedListeners.add(fn);
  return () => {
    workoutUpdatedListeners.delete(fn);
  };
}

export function onWorkoutUpdated(workoutId: string): void {
  for (const fn of workoutUpdatedListeners) {
    try {
      fn(workoutId);
    } catch {
      // one bad listener must not break the save flow
    }
  }
}

/** In-memory trash for the edit-mode undo windows (cancel discards the draft, so nothing leaks). */
type TreeExercise = WorkoutTree['exercises'][number];
type TreeSet = TreeExercise['sets'][number];
const editExerciseTrash: Record<string, Record<string, { block: TreeExercise; index: number }>> = {};
const editSetTrash: Record<string, Record<string, { set: TreeSet; exerciseId: string; index: number }>> = {};

function editRowStamps() {
  const t = now();
  return { createdAt: t, updatedAt: t, deletedAt: null, deviceId: deviceId() };
}

/** 'past' = a new workout with a user-chosen past startedAt (T-055): a real live
 * SQLite row, but the chrono stays frozen at 0 and the rest timer is disabled
 * (spec 03.12), like edit mode. */
export type WorkoutMode = 'live' | 'edit' | 'past';

type TargetSet = WorkoutTargetSet;

export interface SummaryDraft {
  title: string;
  startedAt: number;
  endedAt: number;
  description: string | null;
  photos: string[];
  visibility: import('@/domain/enums').Visibility;
  publishToStrava: boolean;
}

interface ActiveWorkoutState {
  workout: WorkoutTree | null;
  hydrated: boolean;
  /** 'live' = the single active workout (SQLite row); 'edit' = in-memory draft of a completed workout (T-024). */
  mode: WorkoutMode;
  /** Completed workout id being edited; null in live mode. */
  editWorkoutId: string | null;
  /** Frozen chrono (endedAt − startedAt, seconds) shown in edit mode. */
  frozenDurationS: number;
  targets: Record<string, TargetSet[]>;
  restOverrides: Record<string, number>;
  /** Rest duration (seconds) of one block for this workout: the first term of `resolveRestDuration`. */
  setRestOverride: (workoutExerciseId: string, seconds: number) => void;
  summaryDraft: SummaryDraft | null;
  finishOptions: { completeAll?: boolean; dropUncompleted?: boolean } | null;
  setFinishOptions: (opts: { completeAll?: boolean; dropUncompleted?: boolean } | null) => void;
  setSummaryDraft: (patch: Partial<SummaryDraft>) => void;
  prepareSummary: () => void;
  /**
   * How many unvalidated sets "validate all" would save: those with typed
   * values or a placeholder to take them from. A blank row is not one of them.
   */
  countUnvalidated: () => Promise<number>;
  /**
   * "Validate all" (spec 03 §3.10a), done before the summary so that it shows
   * what will be saved: every unvalidated set takes its placeholder values;
   * a row with nothing to log is removed. Returns the number of sets validated.
   */
  validateAll: () => Promise<number>;
  /**
   * "Remove them" (spec 03 §3.10a). Live workout: the unvalidated sets are
   * dropped when the workout is saved, so going back from the summary still
   * shows them. Edit draft: they leave the in-memory draft.
   */
  dropUnvalidated: () => Promise<void>;
  finish: (opts?: { title?: string; description?: string | null; visibility?: import('@/domain/enums').Visibility; startedAt?: number; endedAt?: number; dropUncompleted?: boolean; completeAll?: boolean }) => Promise<{ workout: import('@/db/schema').Workout; records: unknown[] }>;
  hydrate: () => Promise<void>;
  startEmpty: () => Promise<WorkoutTree>;
  startPast: (opts: { title: string; startedAt: number }) => Promise<WorkoutTree>;
  startFromRoutine: (routineId: string) => Promise<WorkoutTree>;
  repeatLast: () => Promise<WorkoutTree | null>;
  repeatWorkout: (sourceId: string) => Promise<WorkoutTree>;
  addExercises: (exerciseIds: string[], opts?: { superset?: boolean }) => Promise<void>;
  replaceExercise: (workoutExerciseId: string, exerciseId: string) => Promise<void>;
  removeExercise: (workoutExerciseId: string) => Promise<void>;
  /** Snapshot of the last removed block kept 5 s for the undo toast (F-006 §3). */
  lastRemovedExerciseId: string | null;
  restoreLastRemovedExercise: () => Promise<boolean>;
  reorder: (orderedWorkoutExerciseIds: string[]) => Promise<void>;
  setSuperset: (workoutExerciseIds: string[], group: number | null) => Promise<void>;
  createSuperset: (workoutExerciseIds: string[]) => Promise<void>;
  breakSuperset: (group: number) => Promise<void>;
  setExerciseNote: (workoutExerciseId: string, note: string | null) => Promise<void>;
  addSet: (workoutExerciseId: string) => Promise<void>;
  updateSet: (
    setId: string,
    patch: Partial<Pick<import('@/db/schema').WorkoutSet, 'weightKg' | 'reps' | 'durationS' | 'distanceM' | 'rpe' | 'setType'>>,
  ) => Promise<void>;
  toggleSet: (
    setId: string,
    valuesIfEmpty?: Partial<Pick<import('@/db/schema').WorkoutSet, 'weightKg' | 'reps' | 'durationS' | 'distanceM' | 'rpe' | 'setType'>>,
  ) => Promise<'completed' | 'uncompleted'>;
  deleteSet: (setId: string) => Promise<void>;
  restoreSet: (setId: string) => Promise<void>;
  setTitle: (title: string) => Promise<void>;
  setStartedAt: (t: number) => Promise<void>;
  abandon: () => Promise<void>;
  clear: () => void;
  /**
   * Edit mode (T-024): loads a completed workout as an in-memory draft.
   * Nothing is written to SQLite until saveEdit(); cancelEdit() discards.
   * Throws ActiveWorkoutExistsError when a live workout is in progress.
   */
  loadForEdit: (workoutId: string) => Promise<WorkoutTree>;
  saveEdit: (opts?: { title?: string; description?: string | null; visibility?: import('@/domain/enums').Visibility; startedAt?: number; endedAt?: number }) => Promise<import('@/db/schema').Workout>;
  cancelEdit: () => void;
}

function targetsKey(workoutId: string): string {
  return `activeWorkout.targets.${workoutId}`;
}

function restKey(workoutId: string): string {
  return `activeWorkout.rest.${workoutId}`;
}

function loadTargets(workoutId: string): Record<string, TargetSet[]> {
  return kvGetJSON<Record<string, TargetSet[]>>(targetsKey(workoutId), {});
}

function saveTargets(workoutId: string, targets: Record<string, TargetSet[]>): void {
  kvSetJSON(targetsKey(workoutId), targets);
}

function loadRest(workoutId: string): Record<string, number> {
  return kvGetJSON<Record<string, number>>(restKey(workoutId), {});
}

function modeKey(workoutId: string): string {
  return `activeWorkout.mode.${workoutId}`;
}

function loadMode(workoutId: string): WorkoutMode {
  return kvGetJSON<WorkoutMode>(modeKey(workoutId), 'live');
}

function saveMode(workoutId: string, mode: WorkoutMode): void {
  kvSetJSON(modeKey(workoutId), mode);
}

function clearMode(workoutId: string): void {
  try {
    const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
    const del = store.remove ?? store.delete;
    del(modeKey(workoutId));
  } catch {}
}

/** In-memory stash of removed blocks for the 5 s undo window (never user data loss). */
const lastRemovedCache: Record<string, Record<string, { targets: TargetSet[]; rest: number | null }>> = {};

/**
 * Test seam (H-015, same pattern as `__setSyncDeps`): bun tests cannot load
 * `@/db/client` (expo-sqlite is native-only and a failed evaluation poisons
 * the shared registry for the whole run), so the store resolves its database
 * through here — the real client in the app, an injected `createTestDb()`
 * under `bun test`. Pass null to restore the real client.
 */
let injectedDb: AppDb | null = null;

export function __setStoreDbForTests(testDb: AppDb | null): void {
  injectedDb = testDb;
}

async function storeDb(): Promise<AppDb> {
  if (injectedDb) return injectedDb;
  // No static import (see above): resolved lazily so this module stays pure-TS.
  return (await import('@/db/client')).db;
}

/**
 * The database for an action that reloads the workout from SQLite afterwards.
 * Keystrokes are written with a short debounce; an action that re-reads the
 * rows before that write lands would put stale values back on screen (and
 * `addSet` would copy them). Flushing first makes SQLite the truth again.
 */
async function settledDb(): Promise<AppDb> {
  await flushPendingSetWrites();
  return storeDb();
}

/**
 * Pending SQLite writes for `updateSet` (G-057): the keystroke path only does
 * the optimistic `set({ workout: next })`; the `workoutsRepo.updateSet` write
 * is flushed debounced (~300 ms) and synchronously before `toggleSet`,
 * `finish`, `abandon` and app background. Merged per set id so rapid
 * keystrokes collapse into one write.
 */
type SetPatch = Partial<
  Pick<import('@/db/schema').WorkoutSet, 'weightKg' | 'reps' | 'durationS' | 'distanceM' | 'rpe' | 'setType'>
>;
const pendingSetPatches = new Map<string, SetPatch>();
let pendingFlushTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Persists every pending `updateSet` write (G-057). Safe to call when empty.
 * The app root calls it when the app leaves the foreground
 * (`useSaveOnBackground`); this store never touches `react-native` itself.
 */
export async function flushPendingSetWrites(): Promise<void> {
  if (pendingFlushTimer != null) {
    clearTimeout(pendingFlushTimer);
    pendingFlushTimer = null;
  }
  if (pendingSetPatches.size === 0) return;
  const entries = [...pendingSetPatches.entries()];
  pendingSetPatches.clear();
  const db = await storeDb();
  for (const [setId, patch] of entries) {
    try {
      workoutsRepo.updateSet(
        db,
        setId,
        patch as unknown as Partial<{
          weightKg: number | null;
          reps: number | null;
          durationS: number | null;
          distanceM: number | null;
          rpe: number | null;
          setType: import('@/domain/enums').SetType;
        }>,
      );
    } catch {
      // A failed flush must not break finish/abandon/toggle; the optimistic
      // state stays and the next flush (or the repo re-read) recovers.
    }
  }
}

function queueSetWrite(setId: string, patch: SetPatch): void {
  const prev = pendingSetPatches.get(setId);
  pendingSetPatches.set(setId, { ...(prev ?? {}), ...patch });
  if (pendingFlushTimer != null) clearTimeout(pendingFlushTimer);
  pendingFlushTimer = setTimeout(() => {
    flushPendingSetWrites();
  }, 300);
}

function saveRest(workoutId: string, rest: Record<string, number>): void {
  kvSetJSON(restKey(workoutId), rest);
}

/**
 * Drops queued keystroke writes for sets that no longer exist (H-015): a
 * debounced flush must never write values into soft-deleted rows after the
 * exercise or set was removed. No-op when nothing is queued.
 */
export function discardPendingSetWrites(setIds: readonly string[]): void {
  for (const id of setIds) pendingSetPatches.delete(id);
}

/**
 * UI cleanup after a removal (H-015 §2): the keyboard focus, the
 * superset-pick selection and the rest timer must not reference removed
 * rows (stale focus kept the keyboard open on a deleted set; the banner
 * kept counting for a deleted exercise). Dynamic imports: logger-ui and
 * timer both import this store, so a static import would cycle; both are
 * already loaded on the logger screen so this resolves from the cache.
 */
async function cleanupAfterRemoval(removedExerciseId: string | null, removedSetIds: readonly string[]): Promise<void> {
  const removed = new Set(removedSetIds);
  try {
    const { useLoggerUi } = await import('@/store/logger-ui');
    const ui = useLoggerUi.getState();
    if (ui.focusedField && removed.has(ui.focusedField.setId)) ui.blur();
    const pick = ui.supersetPick;
    if (pick && removedExerciseId) {
      if (pick.sourceId === removedExerciseId) ui.cancelSupersetPick();
      else if (pick.selected.includes(removedExerciseId)) ui.toggleSupersetPick(removedExerciseId);
    }
  } catch {
    // UI layer unavailable — nothing to clean.
  }
  try {
    if (removedExerciseId) {
      const { useTimer } = await import('@/store/timer');
      const active = useTimer.getState().active;
      if (active && active.workoutExerciseId === removedExerciseId) await useTimer.getState().skip();
    }
  } catch {
    // Timer layer unavailable — nothing to clean.
  }
}

/**
 * "Validate all" at finish: for every unvalidated set, the values it shows as
 * placeholders (target of the routine, or the previous performance when the
 * setting allows it) — the same ones a tap on ✓ would have written.
 */
function placeholderFill(db: AppDb, workout: WorkoutTree, targets: Record<string, TargetSet[]>): Record<string, Partial<SetValues>> {
  const { previousAsPlaceholder } = getSettings();
  const fill: Record<string, Partial<SetValues>> = {};
  for (const we of workout.exercises) {
    if (we.sets.every((s) => s.completed)) continue;
    const previous = workoutsRepo.previousPerformance(db, we.exerciseId, { excludeWorkoutId: workout.id });
    const exerciseTargets = targets[we.id] ?? [];
    we.sets.forEach((s, index) => {
      if (s.completed) return;
      fill[s.id] = fillFromPlaceholders(s, exerciseTargets[index] ?? null, previous[index] ?? null, previousAsPlaceholder);
    });
  }
  return fill;
}

/** The values an unvalidated set would be saved with: its own, then its placeholders. */
function filledValues(s: TreeSet, fill: Partial<SetValues> | undefined): SetValues {
  return {
    weightKg: s.weightKg ?? fill?.weightKg ?? null,
    reps: s.reps ?? fill?.reps ?? null,
    durationS: s.durationS ?? fill?.durationS ?? null,
    distanceM: s.distanceM ?? fill?.distanceM ?? null,
  };
}

type FinishResult = { workout: import('@/db/schema').Workout; records: unknown[] };
/**
 * The save in progress, if any. `finish` is idempotent: a second call while
 * the first one runs (double tap, header button and dock button together)
 * gets the same promise, so a workout is never completed twice.
 */
let finishInFlight: Promise<FinishResult> | null = null;

export const useActiveWorkout = create<ActiveWorkoutState>((set, get) => ({
  workout: null,
  hydrated: false,
  mode: 'live',
  editWorkoutId: null,
  frozenDurationS: 0,
  targets: {},
  restOverrides: {},
  summaryDraft: null,
  finishOptions: null,
  setFinishOptions: (opts) => set({ finishOptions: opts }),
  setSummaryDraft: (patch) => {
    const cur = get().summaryDraft;
    if (!cur) return;
    set({ summaryDraft: { ...cur, ...patch } });
  },
  prepareSummary: () => {
    const { workout, mode } = get();
    if (!workout) return;
    const settings = getSettings();
    // Edit mode: the summary works on the in-memory draft; the end time is
    // the stored one (frozen chrono), not now.
    // A workout logged afterwards (past mode) has no "now": it starts as one
    // hour long, never ending in the future; the summary lets it be changed.
    const endedAt =
      mode === 'edit'
        ? (workout.endedAt ?? workout.startedAt)
        : mode === 'past'
          ? Math.min(Date.now(), workout.startedAt + 3_600_000)
          : Date.now();
    const visibility = workout.visibility ?? settings.defaultVisibility;
    const draft: SummaryDraft = {
      title: workout.title,
      startedAt: workout.startedAt,
      endedAt,
      description: mode === 'edit' ? (workout.description ?? null) : null,
      photos: [],
      visibility,
      // A private workout is never published (spec 16.6): the per-workout
      // toggle starts off for it even when auto-publish is on (T-101).
      publishToStrava: settings.stravaAutoPublish && visibility !== 'private',
    };
    set({ summaryDraft: draft });
  },
  countUnvalidated: async () => {
    const db = await settledDb();
    const { workout, targets } = get();
    if (!workout) return 0;
    const fill = placeholderFill(db, workout, targets);
    let count = 0;
    for (const we of workout.exercises) {
      if (we.sets.every((s) => s.completed)) continue;
      const measureType = measureTypeOf(db, we.exerciseId);
      for (const s of we.sets) {
        if (!s.completed && hasLoggableValues(filledValues(s, fill[s.id]), measureType)) count += 1;
      }
    }
    return count;
  },
  validateAll: async () => {
    const db = await settledDb();
    const { workout, targets, mode } = get();
    if (!workout) return 0;
    const fill = placeholderFill(db, workout, targets);
    const pending = workout.exercises.flatMap((we) => we.sets.filter((s) => !s.completed).map((s) => s.id));
    if (pending.length === 0) {
      set({ finishOptions: null });
      return 0;
    }
    let completed = 0;
    let next: WorkoutTree | null;
    if (mode === 'edit') {
      // The edit draft lives in memory: same rule, nothing written yet.
      const at = now();
      next = {
        ...workout,
        exercises: workout.exercises.map((we) => {
          if (we.sets.every((s) => s.completed)) return we;
          const measureType = measureTypeOf(db, we.exerciseId);
          const sets = we.sets.flatMap((s) => {
            if (s.completed) return [s];
            const values = filledValues(s, fill[s.id]);
            if (!hasLoggableValues(values, measureType)) return [];
            completed += 1;
            return [{ ...s, ...values, completed: true, completedAt: at, prFlags: [] }];
          });
          return { ...we, sets };
        }),
      } as WorkoutTree;
    } else {
      completed = workoutsRepo.validateAllSets(db, workout.id, fill).completed;
      next = workoutsRepo.getActiveWorkout(db);
    }
    set({ workout: next, finishOptions: null });
    const alive = new Set((next?.exercises ?? []).flatMap((we) => we.sets.map((s) => s.id)));
    await cleanupAfterRemoval(null, pending.filter((id) => !alive.has(id)));
    return completed;
  },
  dropUnvalidated: async () => {
    await flushPendingSetWrites();
    const { workout, mode } = get();
    if (!workout) return;
    if (mode !== 'edit') {
      set({ finishOptions: { dropUncompleted: true } });
      return;
    }
    const removed = workout.exercises.flatMap((we) => we.sets.filter((s) => !s.completed).map((s) => s.id));
    set({
      workout: { ...workout, exercises: workout.exercises.map((we) => ({ ...we, sets: we.sets.filter((s) => s.completed) })) } as WorkoutTree,
      finishOptions: null,
    });
    await cleanupAfterRemoval(null, removed);
  },
  finish: (opts) => {
    if (finishInFlight) return finishInFlight;
    const run = async (): Promise<FinishResult> => {
    // Pending keystroke writes land before the workout completes.
    await flushPendingSetWrites();
    const { workout, summaryDraft, finishOptions, mode } = get();
    if (!workout) throw new Error('No active workout');
    if (mode === 'edit') throw new Error('Use saveEdit in edit mode');
    const db = await storeDb();
    const title = opts?.title ?? summaryDraft?.title ?? workout.title;
    const description = opts?.description ?? summaryDraft?.description ?? null;
    const visibility = opts?.visibility ?? summaryDraft?.visibility ?? 'private';
    const startedAt = opts?.startedAt ?? summaryDraft?.startedAt ?? workout.startedAt;
    const endedAt = opts?.endedAt ?? summaryDraft?.endedAt ?? Date.now();
    const completeAll = opts?.completeAll ?? finishOptions?.completeAll;
    const res = workoutsRepo.finishWorkout(db, workout.id, {
      title,
      description,
      visibility,
      startedAt,
      endedAt,
      dropUncompleted: opts?.dropUncompleted ?? finishOptions?.dropUncompleted,
      completeAll,
      fill: completeAll ? placeholderFill(db, workout, get().targets) : undefined,
    });
    try {
      const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
      const del = store.remove ?? store.delete;
      del(targetsKey(workout.id));
      del(restKey(workout.id));
    } catch {}
    clearMode(workout.id);
    try {
      const { useTimer } = await import('@/store/timer');
      await useTimer.getState().skip();
    } catch {}
    set({ workout: null, mode: 'live', editWorkoutId: null, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null });
    return res as unknown as FinishResult;
    };
    finishInFlight = run().finally(() => {
      finishInFlight = null;
    });
    return finishInFlight;
  },
  hydrate: async () => {
    // Never clobber an in-memory edit draft with the live row.
    if (get().mode === 'edit') return;
    const db = await storeDb();
    const workout = workoutsRepo.getActiveWorkout(db);
    if (!workout) {
      set({ workout: null, hydrated: true, targets: {}, restOverrides: {} });
      return;
    }
    const targets = loadTargets(workout.id);
    const restOverrides = loadRest(workout.id);
    // A past workout (T-055) survives a kill as past: frozen chrono, no timer.
    const mode = loadMode(workout.id);
    set({ workout, hydrated: true, mode, targets, restOverrides, frozenDurationS: 0 });
  },
  startEmpty: async () => {
    const db = await storeDb();
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const key = defaultTitleKey(new Date());
    const title = i18n.t(key);
    workoutsRepo.startWorkout(db, { title });
    const tree = workoutsRepo.getActiveWorkout(db);
    if (!tree) throw new Error('Failed to start workout');
    saveTargets(tree.id, {});
    saveRest(tree.id, {});
    set({ workout: tree, mode: 'live', editWorkoutId: null, targets: {}, restOverrides: {} });
    return tree;
  },
  startPast: async ({ title, startedAt }) => {
    const db = await storeDb();
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    workoutsRepo.startWorkout(db, { title, startedAt });
    const tree = workoutsRepo.getActiveWorkout(db);
    if (!tree) throw new Error('Failed to start workout');
    saveTargets(tree.id, {});
    saveRest(tree.id, {});
    saveMode(tree.id, 'past');
    set({ workout: tree, mode: 'past', editWorkoutId: null, frozenDurationS: 0, targets: {}, restOverrides: {} });
    return tree;
  },
  startFromRoutine: async (routineId) => {
    const db = await storeDb();
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const { tree, targets, restOverrides } = workoutsRepo.startWorkoutFromRoutine(db, routineId);
    saveTargets(tree.id, targets);
    saveRest(tree.id, restOverrides);
    set({ workout: tree, mode: 'live', editWorkoutId: null, targets, restOverrides });
    return tree;
  },
  repeatLast: async () => {
    const db = await storeDb();
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const last = workoutsRepo.lastCompletedWorkout(db);
    if (!last) return null;
    const w = workoutsRepo.startWorkout(db, { title: last.title });
    const targets: Record<string, TargetSet[]> = {};
    for (const ex of last.exercises) {
      const we = workoutsRepo.addWorkoutExercise(db, w.id, ex.exerciseId, {
        supersetGroup: ex.supersetGroup,
        note: ex.note,
        restSeconds: ex.restSeconds,
      });
      const list: TargetSet[] = [];
      for (const s of ex.sets) {
        const ns = workoutsRepo.addSet(db, we.id, {
          setType: s.setType,
          weightKg: null,
          reps: null,
          durationS: null,
          distanceM: null,
          rpe: null,
          completed: false,
        } as unknown as Partial<import('@/db/schema').WorkoutSet>);
        list.push({
          setId: ns.id,
          weightKg: s.weightKg,
          repsMin: s.reps,
          repsMax: s.reps,
          durationS: s.durationS,
          distanceM: s.distanceM,
          rpe: s.rpe,
        });
      }
      targets[we.id] = list;
    }
    const tree = workoutsRepo.getActiveWorkout(db);
    if (!tree) throw new Error('Failed to repeat');
    saveTargets(tree.id, targets);
    saveRest(tree.id, {});
    set({ workout: tree, mode: 'live', editWorkoutId: null, targets, restOverrides: {} });
    return tree;
  },
  repeatWorkout: async (sourceId) => {
    const db = await storeDb();
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const src = workoutsRepo.getWorkout(db, sourceId);
    if (!src) throw new Error('Source workout not found');
    // Previous values travel as TARGETS (like repeatLast), not as real values:
    // the repo creates empty uncompleted sets; the source values land here.
    const tree = workoutsRepo.startWorkoutFromWorkout(db, sourceId);
    const srcEx = [...src.exercises].sort((a, b) => a.position - b.position);
    const newEx = [...tree.exercises].sort((a, b) => a.position - b.position);
    const targets: Record<string, TargetSet[]> = {};
    for (let i = 0; i < newEx.length; i++) {
      const sSets = [...(srcEx[i]?.sets ?? [])].sort((a, b) => a.position - b.position);
      const nSets = [...(newEx[i]?.sets ?? [])].sort((a, b) => a.position - b.position);
      targets[newEx[i]!.id] = nSets.map((ns, j) => {
        const s = sSets[j];
        return {
          setId: ns.id,
          weightKg: s?.weightKg ?? null,
          repsMin: s?.reps ?? null,
          repsMax: s?.reps ?? null,
          durationS: s?.durationS ?? null,
          distanceM: s?.distanceM ?? null,
          rpe: s?.rpe ?? null,
        };
      });
    }
    saveTargets(tree.id, targets);
    saveRest(tree.id, {});
    set({ workout: tree, mode: 'live', editWorkoutId: null, targets, restOverrides: {} });
    return tree;
  },
  addExercises: async (exerciseIds, opts) => {
    const { workout, mode } = get();
    if (!workout) throw new Error('No active workout');
    if (mode === 'edit') {
      // In-memory only: ids are real newIds so saveEdit() inserts them.
      const stamps = editRowStamps();
      const startPos = workout.exercises.length > 0 ? Math.max(...workout.exercises.map((e) => e.position)) + 1 : 0;
      const blocks: TreeExercise[] = exerciseIds.map((eid, i) => {
        const weId = newId();
        const setId = newId();
        return {
          id: weId,
          workoutId: workout.id,
          exerciseId: eid,
          position: startPos + i,
          supersetGroup: null,
          note: null,
          restSeconds: null,
          ...stamps,
          sets: [
            {
              id: setId,
              workoutExerciseId: weId,
              position: 0,
              setType: 'N',
              weightKg: null,
              reps: null,
              durationS: null,
              distanceM: null,
              rpe: null,
              completed: false,
              completedAt: null,
              prFlags: [],
              ...stamps,
            },
          ],
        } as unknown as TreeExercise;
      });
      if (opts?.superset && blocks.length >= 2) {
        const group = nextSupersetGroup(workout);
        for (const b of blocks) b.supersetGroup = group;
      }
      set({ workout: { ...workout, exercises: [...workout.exercises, ...blocks] } });
      return;
    }
    const db = await settledDb();
    const ids: string[] = [];
    for (const eid of exerciseIds) {
      const we = workoutsRepo.addWorkoutExercise(db, workout.id, eid);
      workoutsRepo.addSet(db, we.id);
      ids.push(we.id);
    }
    if (opts?.superset && ids.length >= 2) {
      const group = nextSupersetGroup(workoutsRepo.getActiveWorkout(db));
      workoutsRepo.setSuperset(db, ids, group);
    }
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
    if (tree) {
      const t = loadTargets(tree.id);
      for (const id of ids) if (!t[id]) t[id] = [];
      saveTargets(tree.id, t);
      set({ targets: t });
    }
  },
  replaceExercise: async (workoutExerciseId, exerciseId) => {
    const { workout, mode } = get();
    if (mode === 'edit' && workout) {
      set({
        workout: {
          ...workout,
          exercises: workout.exercises.map((e) =>
            e.id !== workoutExerciseId
              ? e
              : {
                  ...e,
                  exerciseId,
                  sets: e.sets.map((s) => ({ ...s, weightKg: null, reps: null, durationS: null, distanceM: null, rpe: null, completed: false, completedAt: null, prFlags: [] })),
                },
          ),
        },
      });
      return;
    }
    const db = await settledDb();
    workoutsRepo.replaceWorkoutExercise(db, workoutExerciseId, exerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  lastRemovedExerciseId: null,
  restoreLastRemovedExercise: async () => {
    const { workout, lastRemovedExerciseId, mode, editWorkoutId } = get();
    if (!workout || !lastRemovedExerciseId) return false;
    if (mode === 'edit' && editWorkoutId) {
      const saved = editExerciseTrash[editWorkoutId]?.[lastRemovedExerciseId];
      if (!saved) {
        set({ lastRemovedExerciseId: null });
        return false;
      }
      const next = [...workout.exercises];
      next.splice(Math.min(saved.index, next.length), 0, saved.block);
      delete editExerciseTrash[editWorkoutId]?.[lastRemovedExerciseId];
      set({ workout: { ...workout, exercises: next }, lastRemovedExerciseId: null });
      return true;
    }
    const saved = lastRemovedCache[workout.id]?.[lastRemovedExerciseId];
    const db = await settledDb();
    workoutsRepo.restoreWorkoutExercise(db, lastRemovedExerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    if (tree && saved) {
      const t = { ...get().targets, [lastRemovedExerciseId]: saved.targets };
      saveTargets(tree.id, t);
      const r = { ...get().restOverrides };
      if (saved.rest != null) r[lastRemovedExerciseId] = saved.rest;
      saveRest(tree.id, r);
      set({ workout: tree, targets: t, restOverrides: r, lastRemovedExerciseId: null });
    } else {
      set({ workout: tree, lastRemovedExerciseId: null });
    }
    return true;
  },
  removeExercise: async (workoutExerciseId) => {
    const { workout, mode, editWorkoutId } = get();
    if (mode === 'edit' && workout && editWorkoutId) {
      const index = workout.exercises.findIndex((e) => e.id === workoutExerciseId);
      const block = workout.exercises[index];
      if (!block) return;
      const doomedSetIds = block.sets.map((s) => s.id);
      discardPendingSetWrites(doomedSetIds);
      const stash = editExerciseTrash[editWorkoutId] ?? {};
      stash[workoutExerciseId] = { block, index };
      editExerciseTrash[editWorkoutId] = stash;
      set({ workout: { ...workout, exercises: workout.exercises.filter((e) => e.id !== workoutExerciseId) }, lastRemovedExerciseId: workoutExerciseId });
      await cleanupAfterRemoval(workoutExerciseId, doomedSetIds);
      setTimeout(() => {
        if (get().lastRemovedExerciseId === workoutExerciseId) set({ lastRemovedExerciseId: null });
        if (editWorkoutId) delete editExerciseTrash[editWorkoutId]?.[workoutExerciseId];
      }, 5000);
      return;
    }
    // H-015: capture the doomed set ids before the soft-delete so the
    // debounced keystroke flush and the UI focus can be cleaned up.
    const doomedSetIds = workout?.exercises.find((e) => e.id === workoutExerciseId)?.sets.map((s) => s.id) ?? [];
    discardPendingSetWrites(doomedSetIds);
    if (workout) {
      const stash = lastRemovedCache[workout.id] ?? {};
      stash[workoutExerciseId] = {
        targets: get().targets[workoutExerciseId] ?? [],
        rest: get().restOverrides[workoutExerciseId] ?? null,
      };
      lastRemovedCache[workout.id] = stash;
    }
    const db = await settledDb();
    workoutsRepo.removeWorkoutExercise(db, workoutExerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree, lastRemovedExerciseId: workoutExerciseId });
    if (tree) {
      const t = { ...get().targets };
      delete t[workoutExerciseId];
      saveTargets(tree.id, t);
      set({ targets: t });
      const r = { ...get().restOverrides };
      delete r[workoutExerciseId];
      saveRest(tree.id, r);
      set({ restOverrides: r });
    }
    // The undo window closes after 5 s.
    const wid = tree?.id ?? workout?.id;
    await cleanupAfterRemoval(workoutExerciseId, doomedSetIds);
    setTimeout(() => {
      if (get().lastRemovedExerciseId === workoutExerciseId) set({ lastRemovedExerciseId: null });
      if (wid) delete lastRemovedCache[wid]?.[workoutExerciseId];
    }, 5000);
  },
  reorder: async (orderedIds) => {
    const { workout, mode } = get();
    if (!workout) return;
    if (mode === 'edit') {
      const rank = new Map(orderedIds.map((id, i) => [id, i]));
      const next = [...workout.exercises].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0)).map((e, i) => ({ ...e, position: i }));
      set({ workout: { ...workout, exercises: next } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.reorderWorkoutExercises(db, workout.id, orderedIds);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setSuperset: async (ids, group) => {
    const { workout, mode } = get();
    if (mode === 'edit' && workout) {
      const wanted = new Set(ids);
      set({ workout: { ...workout, exercises: workout.exercises.map((e) => (wanted.has(e.id) ? { ...e, supersetGroup: group } : e)) } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.setSuperset(db, ids, group);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  createSuperset: async (ids) => {
    const { workout, mode } = get();
    if (!workout || ids.length < 2) return;
    const group = nextSupersetGroup(workout);
    if (mode === 'edit') {
      const wanted = new Set(ids);
      set({ workout: { ...workout, exercises: workout.exercises.map((e) => (wanted.has(e.id) ? { ...e, supersetGroup: group } : e)) } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.setSuperset(db, ids, group);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  breakSuperset: async (group) => {
    const { workout, mode } = get();
    if (!workout) return;
    if (mode === 'edit') {
      set({ workout: { ...workout, exercises: workout.exercises.map((e) => (e.supersetGroup === group ? { ...e, supersetGroup: null } : e)) } });
      return;
    }
    const ids = workout.exercises.filter((e) => e.supersetGroup === group).map((e) => e.id);
    const db = await settledDb();
    workoutsRepo.setSuperset(db, ids, null);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setRestOverride: (workoutExerciseId, seconds) => {
    const { workout, restOverrides } = get();
    if (!workout || restOverrides[workoutExerciseId] === seconds) return;
    const next = { ...restOverrides, [workoutExerciseId]: seconds };
    saveRest(workout.id, next);
    set({ restOverrides: next });
  },
  setExerciseNote: async (workoutExerciseId, note) => {
    const { workout, mode } = get();
    if (!workout) return;
    if (mode === 'edit') {
      // Draft-only: exercise_prefs are untouched so Annuler leaks nothing.
      set({ workout: { ...workout, exercises: workout.exercises.map((e) => (e.id === workoutExerciseId ? { ...e, note } : e)) } });
      return;
    }
    const we = workout.exercises.find((e) => e.id === workoutExerciseId);
    if (!we) return;
    const db = await settledDb();
    workoutsRepo.setWorkoutExerciseNote(db, workoutExerciseId, note);
    setExercisePrefs(db, we.exerciseId, { note });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  addSet: async (workoutExerciseId) => {
    const { workout, mode } = get();
    if (!workout) throw new Error('No active workout');
    if (countSets(workout) >= 150) throw new SetLimitError();
    if (mode === 'edit') {
      const block = workout.exercises.find((e) => e.id === workoutExerciseId);
      if (!block) throw new Error('Exercise not found');
      const last = block.sets[block.sets.length - 1];
      const stamps = editRowStamps();
      const next: TreeSet = {
        id: newId(),
        workoutExerciseId,
        position: last ? last.position + 1 : 0,
        setType: last ? (last.setType === 'W' ? 'N' : last.setType) : 'N',
        weightKg: last?.weightKg ?? null,
        reps: last?.reps ?? null,
        durationS: last?.durationS ?? null,
        distanceM: last?.distanceM ?? null,
        rpe: null,
        completed: false,
        completedAt: null,
        prFlags: [],
        ...stamps,
      } as unknown as TreeSet;
      set({ workout: { ...workout, exercises: workout.exercises.map((e) => (e.id === workoutExerciseId ? { ...e, sets: [...e.sets, next] } : e)) } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.addSet(db, workoutExerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  updateSet: async (setId, patch) => {
    const { workout, mode } = get();
    if (mode === 'edit' && workout) {
      set({
        workout: {
          ...workout,
          exercises: workout.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) })),
        },
      });
      return;
    }
    if (workout) {
      // G-057: rebuild only the exercise that owns setId so untouched
      // ExerciseBlocks keep their identity (no cascading re-renders).
      const next = {
        ...workout,
        exercises: workout.exercises.map((ex) =>
          ex.sets.some((s) => s.id === setId) ? { ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) } : ex,
        ),
      } as WorkoutTree;
      set({ workout: next });
    }
    // G-057: keystroke path never touches SQLite synchronously and never
    // re-reads the tree — the write flushes debounced (~300 ms);
    // blur is covered by the debounce, toggleSet/finish/abandon/background
    // flush explicitly via flushPendingSetWrites().
    queueSetWrite(setId, patch);
  },
  toggleSet: async (setId, valuesIfEmpty) => {
    // A pending keystroke write must land before the completed flip.
    await flushPendingSetWrites();
    const { workout, mode } = get();
    const allSets = workout?.exercises.flatMap((e) => e.sets) ?? [];
    const target = allSets.find((s) => s.id === setId);
    if (!target) throw new Error('Set not found');
    if (mode === 'edit' && workout) {
      if (target.completed) {
        set({
          workout: { ...workout, exercises: workout.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, completed: false, completedAt: null, prFlags: [] } : s)) })) },
        });
        return 'uncompleted';
      }
      const patch = valuesIfEmpty ?? {};
      set({
        workout: { ...workout, exercises: workout.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch, completed: true, completedAt: now(), prFlags: [] } : s)) })) },
      });
      return 'completed';
    }
    const db = await storeDb();
    if (target.completed) {
      workoutsRepo.uncompleteSet(db, setId);
      const tree = workoutsRepo.getActiveWorkout(db);
      set({ workout: tree });
      return 'uncompleted';
    }
    const patch = valuesIfEmpty ?? {};
    workoutsRepo.completeSet(
      db,
      setId,
      patch as unknown as Partial<{ weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null; setType: import('@/domain/enums').SetType }>,
    );
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
    return 'completed';
  },
  deleteSet: async (setId) => {
    const { workout, mode, editWorkoutId } = get();
    if (mode === 'edit' && workout && editWorkoutId) {
      for (const ex of workout.exercises) {
        const index = ex.sets.findIndex((s) => s.id === setId);
        if (index !== -1) {
          const stash = editSetTrash[editWorkoutId] ?? {};
          stash[setId] = { set: ex.sets[index]!, exerciseId: ex.id, index };
          editSetTrash[editWorkoutId] = stash;
          discardPendingSetWrites([setId]);
          set({ workout: { ...workout, exercises: workout.exercises.map((e) => (e.id === ex.id ? { ...e, sets: e.sets.filter((s) => s.id !== setId) } : e)) } });
          await cleanupAfterRemoval(null, [setId]);
          return;
        }
      }
      return;
    }
    // H-015: a debounced keystroke write for this set must not land after
    // the soft-delete (it would write values into a deleted row).
    discardPendingSetWrites([setId]);
    const db = await settledDb();
    workoutsRepo.deleteSet(db, setId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
    await cleanupAfterRemoval(null, [setId]);
  },
  restoreSet: async (setId) => {
    const { workout, mode, editWorkoutId } = get();
    if (mode === 'edit' && workout && editWorkoutId) {
      const saved = editSetTrash[editWorkoutId]?.[setId];
      if (!saved) return;
      const next = workout.exercises.map((e) => {
        if (e.id !== saved.exerciseId) return e;
        const sets = [...e.sets];
        sets.splice(Math.min(saved.index, sets.length), 0, saved.set);
        return { ...e, sets };
      });
      delete editSetTrash[editWorkoutId]?.[setId];
      set({ workout: { ...workout, exercises: next } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.restoreSet(db, setId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setTitle: async (title) => {
    const { workout, mode } = get();
    if (!workout) return;
    if (mode === 'edit') {
      set({ workout: { ...workout, title } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.updateWorkout(db, workout.id, { title });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setStartedAt: async (t) => {
    const { workout, mode } = get();
    if (!workout) return;
    if (mode === 'edit') {
      set({ workout: { ...workout, startedAt: t } });
      return;
    }
    const db = await settledDb();
    workoutsRepo.updateWorkout(db, workout.id, { startedAt: t });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  abandon: async () => {
    // Pending keystroke writes land before the soft-delete (harmless no-op
    // when the rows are deleted right after, but never lost on a crash path).
    await flushPendingSetWrites();
    const { workout, mode } = get();
    if (!workout) return;
    // In edit mode abandon = discard the draft; the completed row is untouched.
    if (mode === 'edit') {
      get().cancelEdit();
      return;
    }
    const db = await storeDb();
    workoutsRepo.abandonWorkout(db, workout.id);
    try {
      const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
      const del = store.remove ?? store.delete;
      del(targetsKey(workout.id));
      del(restKey(workout.id));
    } catch {}
    clearMode(workout.id);
    try {
      const { useTimer } = await import('@/store/timer');
      await useTimer.getState().skip();
    } catch {}
    // Nothing of the discarded session survives in memory: the next workout
    // starts live, with no summary draft and no finish option left over.
    set({ workout: null, mode: 'live', editWorkoutId: null, frozenDurationS: 0, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null });
  },
  clear: () => {
    const { workout, mode } = get();
    if (mode === 'edit') {
      get().cancelEdit();
      return;
    }
    if (workout) {
      try {
        const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
        const del = store.remove ?? store.delete;
        del(targetsKey(workout.id));
        del(restKey(workout.id));
      } catch {}
      clearMode(workout.id);
    }
    set({ workout: null, targets: {}, restOverrides: {} });
  },
  loadForEdit: async (workoutId) => {
    const db = await storeDb();
    const live = workoutsRepo.getActiveWorkout(db);
    if (live) throw new workoutsRepo.ActiveWorkoutExistsError();
    const tree = workoutsRepo.getWorkout(db, workoutId);
    if (!tree) throw new Error('Workout not found');
    if (tree.status === 'active') throw new Error('Cannot edit the active workout');
    // Deep clone: the draft lives in memory only until saveEdit().
    const draft = JSON.parse(JSON.stringify(tree)) as WorkoutTree;
    const frozenDurationS = Math.max(0, Math.floor(((tree.endedAt ?? tree.startedAt) - tree.startedAt) / 1000));
    set({ workout: draft, mode: 'edit', editWorkoutId: workoutId, frozenDurationS, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null, lastRemovedExerciseId: null });
    // « Annuler » is a true cancel: nothing is written as you go — the DB
    // rows are only touched by saveEdit() via replaceWorkoutTree.
    return draft;
  },
  saveEdit: async (opts) => {
    const { workout, editWorkoutId, summaryDraft } = get();
    if (!workout || !editWorkoutId) throw new Error('No workout being edited');
    if (get().mode !== 'edit') throw new Error('Not in edit mode');
    const title = opts?.title ?? summaryDraft?.title ?? workout.title;
    const description = opts?.description ?? summaryDraft?.description ?? workout.description ?? null;
    const visibility = opts?.visibility ?? summaryDraft?.visibility ?? workout.visibility;
    const startedAt = opts?.startedAt ?? summaryDraft?.startedAt ?? workout.startedAt;
    const endedAt = opts?.endedAt ?? summaryDraft?.endedAt ?? workout.endedAt ?? null;
    const db = await storeDb();
    workoutsRepo.replaceWorkoutTree(db, editWorkoutId, {
      title,
      description,
      startedAt,
      endedAt,
      visibility,
      exercises: workout.exercises.map((we) => ({
        id: we.id,
        exerciseId: we.exerciseId,
        position: we.position,
        supersetGroup: we.supersetGroup,
        note: we.note,
        restSeconds: we.restSeconds,
        sets: we.sets.map((s) => ({
          id: s.id,
          position: s.position,
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
          durationS: s.durationS,
          distanceM: s.distanceM,
          rpe: s.rpe,
          completed: !!s.completed,
        })),
      })),
    });
    const updated = workoutsRepo.getWorkout(db, editWorkoutId);
    delete editExerciseTrash[editWorkoutId];
    delete editSetTrash[editWorkoutId];
    set({ workout: null, mode: 'live', editWorkoutId: null, frozenDurationS: 0, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null, lastRemovedExerciseId: null });
    onWorkoutUpdated(editWorkoutId);
    if (!updated) throw new Error('Edited workout not found');
    return updated;
  },
  cancelEdit: () => {
    const { editWorkoutId } = get();
    if (editWorkoutId) {
      delete editExerciseTrash[editWorkoutId];
      delete editSetTrash[editWorkoutId];
    }
    set({ workout: null, mode: 'live', editWorkoutId: null, frozenDurationS: 0, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null, lastRemovedExerciseId: null });
  },
}));

export function useChrono(): string {
  const workout = useActiveWorkout((s) => s.workout);
  const mode = useActiveWorkout((s) => s.mode);
  const frozenDurationS = useActiveWorkout((s) => s.frozenDurationS);
  const summaryEndedAt = useActiveWorkout((s) => s.summaryDraft?.endedAt);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!workout || mode === 'edit' || mode === 'past') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [workout, mode]);
  if (!workout) return formatChrono(0);
  // Edit mode: frozen chrono (endedAt − startedAt), never ticks.
  if (mode === 'edit') return formatChrono(frozenDurationS);
  // Past mode (spec 03.12): "—" until an end time is set, never ticks.
  if (mode === 'past') return pastChronoLabel(workout.startedAt, summaryEndedAt);
  const elapsed = Math.max(0, Math.floor((nowMs - workout.startedAt) / 1000));
  return formatChrono(elapsed);
}

// H-022: « Effacer mes données » resets this store with the rows it mirrors.
registerWipeHook(() => useActiveWorkout.getState().clear());
