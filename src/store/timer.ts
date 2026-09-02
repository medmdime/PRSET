import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { db } from '@/db/client';
import { getExercisePrefs } from '@/db/repo/exercises';
import { resolveRestDuration } from '@/domain/rest-duration';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { cancel, scheduleTimerEnd } from '@/lib/notifications';
import { getSettings } from '@/store/settings';
import { useActiveWorkout } from '@/store/active-workout';

const STORAGE_KEY = 'timer.active';

export interface TimerActive {
  endsAt: number;
  totalS: number;
  workoutExerciseId: string;
  exerciseId: string;
  setNumber: number;
  notifId: string | null;
  startedAt: number;
}

interface TimerState {
  active: TimerActive | null;
  hydrate: () => void;
  start: (opts: { workoutExerciseId: string; exerciseId: string; setNumber: number; totalS: number; exerciseName?: string }) => Promise<void>;
  adjust: (deltaS: number) => Promise<void>;
  skip: () => Promise<void>;
  onSetCompleted: (workoutExerciseId: string, setNumber: number) => Promise<void>;
  onEnded: () => Promise<void>;
}

function load(): TimerActive | null {
  return kvGetJSON<TimerActive | null>(STORAGE_KEY, null);
}

function save(active: TimerActive | null): void {
  if (active) kvSetJSON(STORAGE_KEY, active);
  else {
    try {
      const { kv } = require('@/lib/mmkv') as typeof import('@/lib/mmkv');
      const store = kv() as unknown as { remove: (k: string) => void; delete: (k: string) => void };
      const del = (store.remove ?? store.delete).bind(store);
      del(STORAGE_KEY);
    } catch {}
  }
}

function resolveTotalFor(exerciseId: string, workoutExerciseId: string): number {
  const settings = getSettings();
  const workout = useActiveWorkout.getState().workout;
  const restOverrides = useActiveWorkout.getState().restOverrides;
  const oneOff = restOverrides[workoutExerciseId] ?? null;
  const we = workout?.exercises.find((e) => e.id === workoutExerciseId);
  const workoutRest = we?.restSeconds ?? null;
  let pref: number | null = null;
  try {
    pref = getExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId)?.restSeconds ?? null;
  } catch {}
  return resolveRestDuration(oneOff, workoutRest, pref, settings.restDefaultS);
}

export const useTimer = create<TimerState>((set, get) => ({
  active: load(),
  hydrate: () => {
    const active = load();
    if (!active) {
      set({ active: null });
      return;
    }
    if (active.endsAt <= Date.now()) {
      if (active.notifId) void cancel(active.notifId);
      save(null);
      set({ active: null });
      return;
    }
    set({ active });
  },
  start: async ({ workoutExerciseId, exerciseId, setNumber, totalS, exerciseName }) => {
    const { active } = get();
    if (active?.notifId) await cancel(active.notifId);
    const now = Date.now();
    const endsAt = now + totalS * 1000;
    const settings = getSettings();
    const title = 'Repos terminé';
    const body = exerciseName ? `${exerciseName}, série ${setNumber} — c'est reparti.` : `Série ${setNumber} — c'est reparti.`;
    const notifId = await scheduleTimerEnd({
      fireAt: endsAt,
      title,
      body,
      sound: settings.timerSound,
      vibrate: settings.timerVibration,
    });
    const next: TimerActive = { endsAt, totalS, workoutExerciseId, exerciseId, setNumber, notifId, startedAt: now };
    save(next);
    set({ active: next });
  },
  adjust: async (deltaS) => {
    const { active } = get();
    if (!active) return;
    const now = Date.now();
    const remaining = (active.endsAt - now) / 1000;
    const newRemaining = Math.max(5, Math.min(600, remaining + deltaS));
    const elapsed = active.totalS - remaining;
    const newTotal = Math.max(5, Math.min(600, elapsed + newRemaining));
    const endsAt = now + newRemaining * 1000;
    if (active.notifId) await cancel(active.notifId);
    const settings = getSettings();
    let exerciseName = '';
    try {
      const { resolveExercise } = require('@/catalog/index') as typeof import('@/catalog/index');
      const view = resolveExercise(active.exerciseId, [], 'fr');
      exerciseName = view?.name ?? '';
    } catch {}
    const title = 'Repos terminé';
    const body = exerciseName ? `${exerciseName}, série ${active.setNumber} — c'est reparti.` : `Série ${active.setNumber} — c'est reparti.`;
    const notifId = await scheduleTimerEnd({
      fireAt: endsAt,
      title,
      body,
      sound: settings.timerSound,
      vibrate: settings.timerVibration,
    });
    const next: TimerActive = { ...active, endsAt, totalS: newTotal, notifId };
    save(next);
    set({ active: next });
  },
  skip: async () => {
    const { active } = get();
    if (!active) return;
    if (active.notifId) await cancel(active.notifId);
    save(null);
    set({ active: null });
  },
  onSetCompleted: async (workoutExerciseId, setNumber) => {
    const settings = getSettings();
    if (!settings.restAutoStart) return;
    const workout = useActiveWorkout.getState().workout;
    if (!workout) return;
    const we = workout.exercises.find((e) => e.id === workoutExerciseId);
    if (!we) return;
    if (settings.supersetRestAfterLastOnly && we.supersetGroup != null) {
      const blocks = workout.exercises.map((e) => ({ id: e.id, supersetGroup: e.supersetGroup }));
      const { isLastInGroup } = await import('@/domain/supersets');
      if (!isLastInGroup(blocks as never, workoutExerciseId)) return;
      const groupMembers = workout.exercises.filter((e) => e.supersetGroup === we.supersetGroup);
      let maxRest: number | null = null;
      for (const m of groupMembers) {
        const r = resolveTotalFor(m.exerciseId, m.id);
        if (maxRest == null || r > maxRest) maxRest = r;
      }
      const totalS = maxRest ?? resolveTotalFor(we.exerciseId, workoutExerciseId);
      let exerciseName = '';
      try {
        const { resolveExercise } = require('@/catalog/index') as typeof import('@/catalog/index');
        const view = resolveExercise(we.exerciseId, [], 'fr');
        exerciseName = view?.name ?? '';
      } catch {}
      await get().start({ workoutExerciseId, exerciseId: we.exerciseId, setNumber, totalS, exerciseName });
      return;
    }
    const totalS = resolveTotalFor(we.exerciseId, workoutExerciseId);
    let exerciseName = '';
    try {
      const { resolveExercise } = require('@/catalog/index') as typeof import('@/catalog/index');
      const view = resolveExercise(we.exerciseId, [], 'fr');
      exerciseName = view?.name ?? '';
    } catch {}
    await get().start({ workoutExerciseId, exerciseId: we.exerciseId, setNumber, totalS, exerciseName });
  },
  onEnded: async () => {
    const { active } = get();
    if (!active) return;
    if (active.notifId) await cancel(active.notifId);
    save(null);
    set({ active: null });
  },
}));

export function useTimerRemaining(): number | null {
  const active = useTimer((s) => s.active);
  const [remaining, setRemaining] = useState<number | null>(() => (active ? active.totalS : null));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(id);
  }, [active]);
  if (!active) return null;
  return remaining;
}
