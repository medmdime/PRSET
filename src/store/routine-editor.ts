import { create } from 'zustand';

import { db } from '@/db/client';
import { createRoutine, getRoutine, setRoutineExercises, updateRoutine } from '@/db/repo/routines';
import type { RoutineExerciseInput } from '@/db/repo/routines';
import { getCatalogExercise } from '@/catalog/index';
import { newId } from '@/lib/ids';

interface Draft {
  id: string | null;
  title: string;
  note: string | null;
  exercises: (RoutineExerciseInput & { localId: string })[];
  dirty: boolean;
}

interface RoutineEditorState {
  draft: Draft | null;
  load: (id: string | null) => void;
  setTitle: (t: string) => void;
  setNote: (n: string | null) => void;
  addExercises: (ids: string[], asSuperset?: boolean) => void;
  removeExercise: (localId: string) => void;
  reorder: (orderedIds: string[]) => void;
  addSet: (localId: string) => void;
  updateSet: (localId: string, setId: string, patch: Partial<RoutineExerciseInput['sets'][number]>) => void;
  removeSet: (localId: string, setId: string) => void;
  setBlockRest: (localId: string, rest: number | null) => void;
  setBlockNote: (localId: string, note: string | null) => void;
  setSuperset: (ids: string[], group: number | null) => void;
  save: () => string;
  reset: () => void;
}

function defaultSetsFor(exerciseId: string): RoutineExerciseInput['sets'] {
  const cat = getCatalogExercise(exerciseId);
  const mt = cat?.t ?? 'weight_reps';
  if (mt === 'duration') return [1, 2, 3].map((i) => ({ position: i - 1, setType: 'N' as const, targetDurationS: 60 }));
  if (mt === 'cardio') return [1, 2, 3].map((i) => ({ position: i - 1, setType: 'N' as const, targetDistanceM: 1000, targetDurationS: 300 }));
  return [1, 2, 3].map((i) => ({ position: i - 1, setType: 'N' as const, targetRepsMin: 8, targetRepsMax: 12, targetWeightKg: null }));
}

export const useRoutineEditor = create<RoutineEditorState>((set, get) => ({
  draft: null,
  load: (id) => {
    if (!id) {
      set({ draft: { id: null, title: '', note: null, exercises: [], dirty: false } });
      return;
    }
    const r = getRoutine(db as unknown as import('@/db/types').AppDb, id);
    if (!r) {
      set({ draft: { id: null, title: '', note: null, exercises: [], dirty: false } });
      return;
    }
    const exercises = r.exercises.map((ex) => ({
      id: ex.id,
      localId: ex.id,
      exerciseId: ex.exerciseId,
      position: ex.position,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s) => ({
        id: s.id,
        position: s.position,
        setType: s.setType as import('@/domain/enums').SetType,
        targetRepsMin: s.targetRepsMin,
        targetRepsMax: s.targetRepsMax,
        targetWeightKg: s.targetWeightKg,
        targetRpe: s.targetRpe,
        targetDurationS: s.targetDurationS,
        targetDistanceM: s.targetDistanceM,
      })),
    }));
    set({ draft: { id: r.id, title: r.title, note: r.note, exercises, dirty: false } });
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
    const next: typeof d.exercises = [...d.exercises];
    const newIds: string[] = [];
    for (const eid of ids) {
      const localId = newId();
      newIds.push(localId);
      next.push({ localId, id: undefined, exerciseId: eid, position: next.length, supersetGroup: null, restSeconds: null, note: null, sets: defaultSetsFor(eid) as never });
    }
    if (asSuperset && newIds.length >= 2) {
      const max = Math.max(0, ...next.map((e) => e.supersetGroup ?? 0));
      const g = max + 1;
      for (const id of newIds) {
        const ex = next.find((e) => e.localId === id);
        if (ex) ex.supersetGroup = g;
      }
    }
    set({ draft: { ...d, exercises: next, dirty: true } });
  },
  removeExercise: (localId) => {
    const d = get().draft;
    if (!d) return;
    set({ draft: { ...d, exercises: d.exercises.filter((e) => e.localId !== localId), dirty: true } });
  },
  reorder: (orderedIds) => {
    const d = get().draft;
    if (!d) return;
    const map = new Map(d.exercises.map((e) => [e.localId, e]));
    const next = orderedIds.map((id, idx) => ({ ...map.get(id)!, position: idx }));
    set({ draft: { ...d, exercises: next, dirty: true } });
  },
  addSet: (localId) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    const last = ex.sets[ex.sets.length - 1];
    const newSet = last ? { ...last, id: undefined, position: ex.sets.length } : { position: 0, setType: 'N' as const, targetRepsMin: 8, targetRepsMax: 12 };
    ex.sets = [...ex.sets, newSet as never];
    set({ draft: { ...d, dirty: true } });
  },
  updateSet: (localId, setId, patch) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    ex.sets = ex.sets.map((s) => ((s as unknown as { id?: string }).id === setId || (s as unknown as { position: number }).position === (patch as unknown as { position: number }).position ? { ...s, ...patch } : s)) as never;
    const idx = ex.sets.findIndex((s) => (s as unknown as { id?: string }).id === setId);
    if (idx !== -1) ex.sets[idx] = { ...ex.sets[idx]!, ...patch } as never;
    set({ draft: { ...d, dirty: true } });
  },
  removeSet: (localId, setId) => {
    const d = get().draft;
    if (!d) return;
    const ex = d.exercises.find((e) => e.localId === localId);
    if (!ex) return;
    ex.sets = ex.sets.filter((s) => (s as unknown as { id?: string }).id !== setId) as never;
    if (ex.sets.length === 0) ex.sets = defaultSetsFor(ex.exerciseId) as never;
    set({ draft: { ...d, dirty: true } });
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
  save: () => {
    const d = get().draft;
    if (!d) throw new Error('No draft');
    if (!d.title.trim()) throw new Error('Title required');
    let routineId = d.id;
    if (!routineId) {
      const r = createRoutine(db as unknown as import('@/db/types').AppDb, { title: d.title.trim(), note: d.note });
      routineId = r.id;
    } else {
      updateRoutine(db as unknown as import('@/db/types').AppDb, routineId, { title: d.title.trim(), note: d.note });
    }
    const inputs: RoutineExerciseInput[] = d.exercises.map((ex, idx) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      position: idx,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s, sIdx) => ({
        id: (s as unknown as { id?: string }).id,
        position: sIdx,
        setType: (s as unknown as { setType: import('@/domain/enums').SetType }).setType ?? 'N',
        targetRepsMin: (s as unknown as { targetRepsMin?: number | null }).targetRepsMin ?? null,
        targetRepsMax: (s as unknown as { targetRepsMax?: number | null }).targetRepsMax ?? null,
        targetWeightKg: (s as unknown as { targetWeightKg?: number | null }).targetWeightKg ?? null,
        targetRpe: (s as unknown as { targetRpe?: number | null }).targetRpe ?? null,
        targetDurationS: (s as unknown as { targetDurationS?: number | null }).targetDurationS ?? null,
        targetDistanceM: (s as unknown as { targetDistanceM?: number | null }).targetDistanceM ?? null,
      })),
    }));
    setRoutineExercises(db as unknown as import('@/db/types').AppDb, routineId, inputs);
    set({ draft: { ...d, id: routineId, dirty: false } });
    return routineId;
  },
  reset: () => set({ draft: null }),
}));
