// Routine editor draft (F-008, spec 04.2). Bun-safe: no `@/db/client` import —
// screens pass the app `db`, tests pass `createTestDb()`. Every draft set
// carries a stable `id` so `updateSet`/`removeSet` match by id only.

import { create } from 'zustand';

import { getCatalogExercise } from '@/catalog/index';
import { createRoutine, getRoutine, setRoutineExercises, updateRoutine } from '@/db/repo/routines';
import type { RoutineExerciseInput } from '@/db/repo/routines';
import type { AppDb } from '@/db/types';
import type { SetType } from '@/domain/enums';
import { newId } from '@/lib/ids';

export interface DraftSet {
  id: string;
  position: number;
  setType: SetType;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetWeightKg: number | null;
  targetRpe: number | null;
  targetDurationS: number | null;
  targetDistanceM: number | null;
}

export interface DraftExercise {
  localId: string;
  id?: string;
  exerciseId: string;
  position: number;
  supersetGroup: number | null;
  restSeconds: number | null;
  note: string | null;
  sets: DraftSet[];
}

export interface Draft {
  id: string | null;
  title: string;
  note: string | null;
  exercises: DraftExercise[];
  dirty: boolean;
}

interface RoutineEditorState {
  draft: Draft | null;
  /** Set by the editor before opening the picker so the next pick replaces. */
  pendingReplace: string | null;
  lastRemovedExercise: { ex: DraftExercise; index: number } | null;
  lastRemovedSet: { set: DraftSet; index: number; localId: string } | null;
  load: (db: AppDb, id: string | null) => void;
  setTitle: (t: string) => void;
  setNote: (n: string | null) => void;
  addExercises: (ids: string[], asSuperset?: boolean) => void;
  replaceExercise: (localId: string, exerciseId: string) => void;
  removeExercise: (localId: string) => void;
  restoreLastRemovedExercise: () => void;
  reorder: (orderedIds: string[]) => void;
  addSet: (localId: string) => void;
  updateSet: (localId: string, setId: string, patch: Partial<DraftSet>) => void;
  removeSet: (localId: string, setId: string) => void;
  restoreLastRemovedSet: () => void;
  setBlockRest: (localId: string, rest: number | null) => void;
  setBlockNote: (localId: string, note: string | null) => void;
  setSuperset: (ids: string[], group: number | null) => void;
  setPendingReplace: (localId: string | null) => void;
  save: (db: AppDb) => string;
  reset: () => void;
}

function emptySet(position: number, mt: string): DraftSet {
  const base = { id: newId(), position, setType: 'N' as SetType };
  if (mt === 'duration') return { ...base, targetRepsMin: null, targetRepsMax: null, targetWeightKg: null, targetRpe: null, targetDurationS: 60, targetDistanceM: null };
  if (mt === 'cardio')
    return { ...base, targetRepsMin: null, targetRepsMax: null, targetWeightKg: null, targetRpe: null, targetDurationS: 300, targetDistanceM: 1000 };
  return { ...base, targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: null, targetRpe: null, targetDurationS: null, targetDistanceM: null };
}

function defaultSetsFor(exerciseId: string): DraftSet[] {
  const mt = getCatalogExercise(exerciseId)?.t ?? 'weight_reps';
  return [0, 1, 2].map((i) => emptySet(i, mt));
}

function toDraftSet(s: RoutineExerciseInput['sets'][number], position: number): DraftSet {
  return {
    id: s.id ?? newId(),
    position,
    setType: s.setType,
    targetRepsMin: s.targetRepsMin ?? null,
    targetRepsMax: s.targetRepsMax ?? null,
    targetWeightKg: s.targetWeightKg ?? null,
    targetRpe: s.targetRpe ?? null,
    targetDurationS: s.targetDurationS ?? null,
    targetDistanceM: s.targetDistanceM ?? null,
  };
}

export const useRoutineEditor = create<RoutineEditorState>((set, get) => ({
  draft: null,
  pendingReplace: null,
  /** Undo buffers for the toast actions (spec 04.2: delete → toast + undo). */
  lastRemovedExercise: null as { ex: DraftExercise; index: number } | null,
  lastRemovedSet: null as { set: DraftSet; index: number; localId: string } | null,
  load: (db, id) => {
    if (!id) {
      set({ draft: { id: null, title: '', note: null, exercises: [], dirty: false }, pendingReplace: null });
      return;
    }
    const r = getRoutine(db, id);
    if (!r) {
      set({ draft: { id: null, title: '', note: null, exercises: [], dirty: false }, pendingReplace: null });
      return;
    }
    const exercises: DraftExercise[] = r.exercises.map((ex) => ({
      id: ex.id,
      localId: ex.id,
      exerciseId: ex.exerciseId,
      position: ex.position,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s, idx) => toDraftSet(s as unknown as RoutineExerciseInput['sets'][number], idx)),
    }));
    set({ draft: { id: r.id, title: r.title, note: r.note, exercises, dirty: false }, pendingReplace: null });
  },
  setTitle: (title) => {
    const d = get().draft;
    if (!d) return;
    set({ draft: { ...d, title, dirty: true } });
  },
  setNote: (note) => {
    const d = get().draft;
    if (!d) return;
    set({ draft: { ...d, note, dirty: true } });
  },
  addExercises: (ids, asSuperset) => {
    const d = get().draft;
    if (!d) return;
    const next: DraftExercise[] = [...d.exercises];
    const newIds: string[] = [];
    for (const eid of ids) {
      const localId = newId();
      newIds.push(localId);
      next.push({ localId, exerciseId: eid, position: next.length, supersetGroup: null, restSeconds: null, note: null, sets: defaultSetsFor(eid) });
    }
    if (asSuperset && newIds.length >= 2) {
      const max = Math.max(0, ...next.map((e) => e.supersetGroup ?? 0));
      for (const lid of newIds) {
        const ex = next.find((e) => e.localId === lid);
        if (ex) ex.supersetGroup = max + 1;
      }
    }
    set({ draft: { ...d, exercises: next, dirty: true } });
  },
  replaceExercise: (localId, exerciseId) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    ex.exerciseId = exerciseId;
    const currentMt = getCatalogExercise(ex.exerciseId)?.t;
    const prevMt = ex.sets.length > 0 && ex.sets[0]?.targetDurationS != null ? 'duration' : null;
    if (currentMt !== prevMt && (currentMt === 'duration' || currentMt === 'cardio' || prevMt === 'duration')) {
      ex.sets = defaultSetsFor(exerciseId);
    }
    set({ draft: { ...d, dirty: true }, pendingReplace: null });
  },
  removeExercise: (localId) => {
    const d = get().draft;
    if (!d) return;
    const index = d.exercises.findIndex((e) => e.localId === localId);
    if (index < 0) return;
    const removed = d.exercises[index];
    if (!removed) return;
    set({
      draft: { ...d, exercises: d.exercises.filter((e) => e.localId !== localId), dirty: true },
      lastRemovedExercise: { ex: removed, index },
    });
  },
  restoreLastRemovedExercise: () => {
    const d = get().draft;
    const backup = get().lastRemovedExercise;
    if (!d || !backup) return;
    const next = [...d.exercises];
    next.splice(Math.min(backup.index, next.length), 0, backup.ex);
    set({ draft: { ...d, exercises: next.map((e, idx) => ({ ...e, position: idx })), dirty: true }, lastRemovedExercise: null });
  },  reorder: (orderedIds) => {
    const d = get().draft;
    if (!d) return;
    const map = new Map(d.exercises.map((e) => [e.localId, e]));
    const next: DraftExercise[] = [];
    orderedIds.forEach((id, idx) => {
      const ex = map.get(id);
      if (ex) next.push({ ...ex, position: idx });
    });
    if (next.length !== d.exercises.length) return;
    set({ draft: { ...d, exercises: next, dirty: true } });
  },
  addSet: (localId) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    const last = ex.sets[ex.sets.length - 1];
    const fresh: DraftSet = last
      ? { ...last, id: newId(), position: ex.sets.length }
      : emptySet(0, getCatalogExercise(ex.exerciseId)?.t ?? 'weight_reps');
    ex.sets = [...ex.sets, fresh];
    set({ draft: { ...d, dirty: true } });
  },
  updateSet: (localId, setId, patch) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex || !ex.sets.some((s) => s.id === setId)) return;
    ex.sets = ex.sets.map((s) => (s.id === setId ? { ...s, ...patch, id: s.id } : s));
    set({ draft: { ...d, dirty: true } });
  },
  removeSet: (localId, setId) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex || ex.sets.length <= 1) return;
    const index = ex.sets.findIndex((s) => s.id === setId);
    if (index < 0) return;
    const removed = ex.sets[index];
    if (!removed) return;
    ex.sets = ex.sets.filter((s) => s.id !== setId).map((s, idx) => ({ ...s, position: idx }));
    set({ draft: { ...d, dirty: true }, lastRemovedSet: { set: removed, index, localId } });
  },
  restoreLastRemovedSet: () => {
    const d = get().draft;
    const backup = get().lastRemovedSet;
    if (!d || !backup) return;
    const ex = d.exercises.find((e) => e.localId === backup.localId);
    if (!ex) return;
    const next = [...ex.sets];
    next.splice(Math.min(backup.index, next.length), 0, backup.set);
    ex.sets = next.map((s, idx) => ({ ...s, position: idx }));
    set({ draft: { ...d, dirty: true }, lastRemovedSet: null });
  },
  setBlockRest: (localId, rest) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    ex.restSeconds = rest;
    set({ draft: { ...d, dirty: true } });
  },
  setBlockNote: (localId, note) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    ex.note = note;
    set({ draft: { ...d, dirty: true } });
  },
  setSuperset: (ids, group) => {
    const d = get().draft;
    if (!d) return;
    for (const ex of d.exercises) {
      if (ids.includes(ex.localId)) ex.supersetGroup = group;
    }
    set({ draft: { ...d, dirty: true } });
  },
  setPendingReplace: (localId) => set({ pendingReplace: localId }),
  save: (db) => {
    const d = get().draft;
    if (!d) throw new Error('No draft');
    if (!d.title.trim()) throw new Error('Title required');
    let routineId = d.id;
    if (!routineId) {
      routineId = createRoutine(db, { title: d.title.trim(), note: d.note }).id;
    } else {
      updateRoutine(db, routineId, { title: d.title.trim(), note: d.note });
    }
    const inputs: RoutineExerciseInput[] = d.exercises.map((ex, idx) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      position: idx,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s, sIdx) => ({
        position: sIdx,
        setType: s.setType,
        targetRepsMin: s.targetRepsMin,
        targetRepsMax: s.targetRepsMax,
        targetWeightKg: s.targetWeightKg,
        targetRpe: s.targetRpe,
        targetDurationS: s.targetDurationS,
        targetDistanceM: s.targetDistanceM,
      })),
    }));
    setRoutineExercises(db, routineId, inputs);
    const saved = getRoutine(db, routineId);
    if (saved) {
      const exercises: DraftExercise[] = saved.exercises.map((ex) => ({
        id: ex.id,
        localId: ex.id,
        exerciseId: ex.exerciseId,
        position: ex.position,
        supersetGroup: ex.supersetGroup,
        restSeconds: ex.restSeconds,
        note: ex.note,
        sets: ex.sets.map((s, idx) => toDraftSet(s as unknown as RoutineExerciseInput['sets'][number], idx)),
      }));
      set({ draft: { ...d, id: routineId, exercises, dirty: false } });
    } else {
      set({ draft: { ...d, id: routineId, dirty: false } });
    }
    return routineId;
  },
  reset: () => set({ draft: null, pendingReplace: null }),
}));
