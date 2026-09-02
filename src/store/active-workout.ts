import { create } from 'zustand';
import { useEffect, useState } from 'react';
import { eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { workoutExercises } from '@/db/schema';
import * as workoutsRepo from '@/db/repo/workouts';
import * as routinesRepo from '@/db/repo/routines';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import type { WorkoutTree } from '@/db/repo/workouts';
import { formatChrono } from '@/domain/calc';
import { defaultTitleKey } from '@/domain/workout-title';
import { countSets, nextSupersetGroup } from '@/domain/active-workout-helpers';
import { stampUpdate } from '@/db/repo/_util';
import { kv, kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import i18n from '@/i18n';

export class SetLimitError extends Error {
  constructor() {
    super('Set limit reached');
    this.name = 'SetLimitError';
  }
}

type TargetSet = {
  setId: string;
  repsMin?: number | null;
  repsMax?: number | null;
  weightKg?: number | null;
  rpe?: number | null;
  durationS?: number | null;
  distanceM?: number | null;
};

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
  targets: Record<string, TargetSet[]>;
  restOverrides: Record<string, number>;
  summaryDraft: SummaryDraft | null;
  finishOptions: { completeAll?: boolean; dropUncompleted?: boolean } | null;
  setFinishOptions: (opts: { completeAll?: boolean; dropUncompleted?: boolean } | null) => void;
  setSummaryDraft: (patch: Partial<SummaryDraft>) => void;
  prepareSummary: () => void;
  finish: (opts?: { title?: string; description?: string | null; visibility?: import('@/domain/enums').Visibility; startedAt?: number; endedAt?: number; dropUncompleted?: boolean; completeAll?: boolean }) => Promise<{ workout: import('@/db/schema').Workout; records: unknown[] }>;
  hydrate: () => Promise<void>;
  startEmpty: () => Promise<WorkoutTree>;
  startFromRoutine: (routineId: string) => Promise<WorkoutTree>;
  repeatLast: () => Promise<WorkoutTree | null>;
  addExercises: (exerciseIds: string[], opts?: { superset?: boolean }) => Promise<void>;
  replaceExercise: (workoutExerciseId: string, exerciseId: string) => Promise<void>;
  removeExercise: (workoutExerciseId: string) => Promise<void>;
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

function saveRest(workoutId: string, rest: Record<string, number>): void {
  kvSetJSON(restKey(workoutId), rest);
}

export const useActiveWorkout = create<ActiveWorkoutState>((set, get) => ({
  workout: null,
  hydrated: false,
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
    const { workout } = get();
    if (!workout) return;
    const { getSettings } = require('@/store/settings') as typeof import('@/store/settings');
    const settings = getSettings();
    const now = Date.now();
    const endedAt = now;
    const title = workout.title;
    const draft: SummaryDraft = {
      title,
      startedAt: workout.startedAt,
      endedAt,
      description: null,
      photos: [],
      visibility: settings.defaultVisibility,
      publishToStrava: settings.stravaAutoPublish,
    };
    set({ summaryDraft: draft });
  },
  finish: async (opts) => {
    const { workout, summaryDraft, finishOptions } = get();
    if (!workout) throw new Error('No active workout');
    const title = opts?.title ?? summaryDraft?.title ?? workout.title;
    const description = opts?.description ?? summaryDraft?.description ?? null;
    const visibility = opts?.visibility ?? summaryDraft?.visibility ?? 'private';
    const startedAt = opts?.startedAt ?? summaryDraft?.startedAt ?? workout.startedAt;
    const endedAt = opts?.endedAt ?? summaryDraft?.endedAt ?? Date.now();
    const res = workoutsRepo.finishWorkout(db, workout.id, {
      title,
      description,
      visibility,
      startedAt,
      endedAt,
      dropUncompleted: opts?.dropUncompleted ?? finishOptions?.dropUncompleted,
      completeAll: opts?.completeAll ?? finishOptions?.completeAll,
    });
    try {
      const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
      const del = store.remove ?? store.delete;
      del(targetsKey(workout.id));
      del(restKey(workout.id));
    } catch {}
    try {
      const { useTimer } = await import('@/store/timer');
      await useTimer.getState().skip();
    } catch {}
    set({ workout: null, targets: {}, restOverrides: {}, summaryDraft: null, finishOptions: null });
    return res as unknown as { workout: import('@/db/schema').Workout; records: unknown[] };
  },
  hydrate: async () => {
    const workout = workoutsRepo.getActiveWorkout(db);
    if (!workout) {
      set({ workout: null, hydrated: true, targets: {}, restOverrides: {} });
      return;
    }
    const targets = loadTargets(workout.id);
    const restOverrides = loadRest(workout.id);
    set({ workout, hydrated: true, targets, restOverrides });
  },
  startEmpty: async () => {
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const key = defaultTitleKey(new Date());
    const title = i18n.t(key);
    workoutsRepo.startWorkout(db, { title });
    const tree = workoutsRepo.getActiveWorkout(db);
    if (!tree) throw new Error('Failed to start workout');
    saveTargets(tree.id, {});
    saveRest(tree.id, {});
    set({ workout: tree, targets: {}, restOverrides: {} });
    return tree;
  },
  startFromRoutine: async (routineId) => {
    const existing = workoutsRepo.getActiveWorkout(db);
    if (existing) throw new workoutsRepo.ActiveWorkoutExistsError();
    const routine = routinesRepo.getRoutine(db, routineId);
    if (!routine) throw new Error('Routine not found');
    const w = workoutsRepo.startWorkout(db, { title: routine.title, routineId });
    const targets: Record<string, TargetSet[]> = {};
    const restOverrides: Record<string, number> = {};
    for (const re of routine.exercises) {
      const prefs = getExercisePrefs(db, re.exerciseId);
      const note = re.note ?? prefs?.note ?? null;
      const restSeconds = re.restSeconds ?? prefs?.restSeconds ?? null;
      const we = workoutsRepo.addWorkoutExercise(db, w.id, re.exerciseId, {
        supersetGroup: re.supersetGroup,
        note,
        restSeconds,
      });
      if (re.restSeconds != null) restOverrides[we.id] = re.restSeconds;
      const list: TargetSet[] = [];
      for (const rs of re.sets) {
        const s = workoutsRepo.addSet(db, we.id, {
          setType: rs.setType,
          weightKg: null,
          reps: null,
          durationS: null,
          distanceM: null,
          rpe: null,
          completed: false,
        } as unknown as Partial<import('@/db/schema').WorkoutSet>);
        list.push({
          setId: s.id,
          repsMin: rs.targetRepsMin,
          repsMax: rs.targetRepsMax,
          weightKg: rs.targetWeightKg,
          rpe: rs.targetRpe,
          durationS: rs.targetDurationS,
          distanceM: rs.targetDistanceM,
        });
      }
      targets[we.id] = list;
    }
    routinesRepo.touchRoutineUsed(db, routineId);
    const tree = workoutsRepo.getActiveWorkout(db);
    if (!tree) throw new Error('Failed to start from routine');
    saveTargets(tree.id, targets);
    saveRest(tree.id, restOverrides);
    set({ workout: tree, targets, restOverrides });
    return tree;
  },
  repeatLast: async () => {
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
    set({ workout: tree, targets, restOverrides: {} });
    return tree;
  },
  addExercises: async (exerciseIds, opts) => {
    const { workout } = get();
    if (!workout) throw new Error('No active workout');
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
    workoutsRepo.replaceWorkoutExercise(db, workoutExerciseId, exerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  removeExercise: async (workoutExerciseId) => {
    workoutsRepo.removeWorkoutExercise(db, workoutExerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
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
  },
  reorder: async (orderedIds) => {
    const { workout } = get();
    if (!workout) return;
    workoutsRepo.reorderWorkoutExercises(db, workout.id, orderedIds);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setSuperset: async (ids, group) => {
    workoutsRepo.setSuperset(db, ids, group);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  createSuperset: async (ids) => {
    const { workout } = get();
    if (!workout || ids.length < 2) return;
    const group = nextSupersetGroup(workoutsRepo.getActiveWorkout(db));
    workoutsRepo.setSuperset(db, ids, group);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  breakSuperset: async (group) => {
    const { workout } = get();
    if (!workout) return;
    const ids = workout.exercises.filter((e) => e.supersetGroup === group).map((e) => e.id);
    workoutsRepo.setSuperset(db, ids, null);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setExerciseNote: async (workoutExerciseId, note) => {
    const { workout } = get();
    if (!workout) return;
    const we = workout.exercises.find((e) => e.id === workoutExerciseId);
    if (!we) return;
    db.update(workoutExercises)
      .set({ note, ...stampUpdate() } as unknown as Record<string, unknown> as never)
      .where(eq(workoutExercises.id, workoutExerciseId))
      .run();
    setExercisePrefs(db, we.exerciseId, { note });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  addSet: async (workoutExerciseId) => {
    const { workout } = get();
    if (!workout) throw new Error('No active workout');
    if (countSets(workout) >= 150) throw new SetLimitError();
    workoutsRepo.addSet(db, workoutExerciseId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  updateSet: async (setId, patch) => {
    const { workout } = get();
    if (workout) {
      const next = {
        ...workout,
        exercises: workout.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        })),
      } as WorkoutTree;
      set({ workout: next });
    }
    workoutsRepo.updateSet(
      db,
      setId,
      patch as unknown as Partial<{ weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null; setType: import('@/domain/enums').SetType }>,
    );
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  toggleSet: async (setId, valuesIfEmpty) => {
    const { workout } = get();
    const allSets = workout?.exercises.flatMap((e) => e.sets) ?? [];
    const target = allSets.find((s) => s.id === setId);
    if (!target) throw new Error('Set not found');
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
    workoutsRepo.deleteSet(db, setId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  restoreSet: async (setId) => {
    workoutsRepo.restoreSet(db, setId);
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setTitle: async (title) => {
    const { workout } = get();
    if (!workout) return;
    workoutsRepo.updateWorkout(db, workout.id, { title });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  setStartedAt: async (t) => {
    const { workout } = get();
    if (!workout) return;
    workoutsRepo.updateWorkout(db, workout.id, { startedAt: t });
    const tree = workoutsRepo.getActiveWorkout(db);
    set({ workout: tree });
  },
  abandon: async () => {
    const { workout } = get();
    if (!workout) return;
    workoutsRepo.abandonWorkout(db, workout.id);
    try {
      const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
      const del = store.remove ?? store.delete;
      del(targetsKey(workout.id));
      del(restKey(workout.id));
    } catch {}
    try {
      const { useTimer } = await import('@/store/timer');
      await useTimer.getState().skip();
    } catch {}
    set({ workout: null, targets: {}, restOverrides: {} });
  },
  clear: () => {
    const { workout } = get();
    if (workout) {
      try {
        const store = kv() as unknown as { delete: (k: string) => void; remove: (k: string) => void };
        const del = store.remove ?? store.delete;
        del(targetsKey(workout.id));
        del(restKey(workout.id));
      } catch {}
    }
    set({ workout: null, targets: {}, restOverrides: {} });
  },
}));

export function useChrono(): string {
  const workout = useActiveWorkout((s) => s.workout);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!workout) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [workout]);
  if (!workout) return formatChrono(0);
  const elapsed = Math.max(0, Math.floor((now - workout.startedAt) / 1000));
  return formatChrono(elapsed);
}
