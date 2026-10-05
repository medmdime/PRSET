import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { db } from '@/db/client';
import { getExercisePrefs, listCustomExercises } from '@/db/repo/exercises';
import { resolveExercise } from '@/catalog/index';
import { resolveRestDuration } from '@/domain/rest-duration';
import i18n from '@/i18n';
import { kv, kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { registerWipeHook } from '@/lib/wipe-hooks';
import { getLocale } from '@/lib/locale';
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
      const store = kv() as unknown as { remove: (k: string) => void; delete: (k: string) => void };
      const del = (store.remove ?? store.delete).bind(store);
      del(STORAGE_KEY);
    } catch {}
  }
}

/** Rest (seconds) a block gets right now: session override, then the block's own, then the exercise preference, then the global default. */
export function resolveTotalFor(exerciseId: string, workoutExerciseId: string): number {
  const settings = getSettings();
  const workout = useActiveWorkout.getState().workout;
  const restOverrides = useActiveWorkout.getState().restOverrides;
  const oneOff = restOverrides[workoutExerciseId] ?? null;
  const we = workout?.exercises.find((e) => e.id === workoutExerciseId);
  const workoutRest = we?.restSeconds ?? null;
  let pref: number | null = null;
  try {
    pref = getExercisePrefs(db, exerciseId)?.restSeconds ?? null;
  } catch {}
  return resolveRestDuration(oneOff, workoutRest, pref, settings.restDefaultS);
}

/** Exercise display name, resolving custom exercises from the repo (F-005 §9). */
function resolveTimerExerciseName(exerciseId: string): string {
  try {
    const customs = listCustomExercises(db);
    const locale = getLocale();
    return resolveExercise(exerciseId, customs, locale)?.name ?? '';
  } catch {
    return '';
  }
}

function notificationBody(exerciseName: string, setNumber: number): string {
  return i18n.t('workout.timer.notificationBody', { exercise: exerciseName, n: setNumber });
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
    // Past mode (T-055, spec 03.12): rest timer disabled, like edit mode.
    if (useActiveWorkout.getState().mode !== 'live') return;
    const { active } = get();
    if (active?.notifId) await cancel(active.notifId);
    const now = Date.now();
    const endsAt = now + totalS * 1000;
    const settings = getSettings();
    const name = exerciseName ?? resolveTimerExerciseName(exerciseId);
    // G-068: a native-module failure (e.g. the RN PushNotificationIOS getter
    // throwing inside metroRequire) must never take the logger down — the
    // in-app timer runs on without the system notification.
    let notifId: string | null = null;
    try {
      notifId = await scheduleTimerEnd({
        fireAt: endsAt,
        title: i18n.t('workout.timer.notificationTitle'),
        body: notificationBody(name, setNumber),
        sound: settings.timerSound,
        vibrate: settings.timerVibration,
      });
    } catch {
      notifId = null;
    }
    const next: TimerActive = { endsAt, totalS, workoutExerciseId, exerciseId, setNumber, notifId, startedAt: now };
    save(next);
    set({ active: next });
  },
  adjust: async (deltaS) => {
    const { active } = get();
    if (!active) return;
    const now = Date.now();
    const remaining = (active.endsAt - now) / 1000;
    // Spec 13.5: never below 15 s.
    const newRemaining = Math.max(15, Math.min(600, remaining + deltaS));
    const elapsed = active.totalS - remaining;
    const newTotal = Math.max(15, Math.min(600, elapsed + newRemaining));
    const endsAt = now + newRemaining * 1000;
    if (active.notifId) await cancel(active.notifId);
    const settings = getSettings();
    const exerciseName = resolveTimerExerciseName(active.exerciseId);
    // G-068: same guard as start() — adjusting never throws.
    let notifId: string | null = null;
    try {
      notifId = await scheduleTimerEnd({
        fireAt: endsAt,
        title: i18n.t('workout.timer.notificationTitle'),
        body: notificationBody(exerciseName, active.setNumber),
        sound: settings.timerSound,
        vibrate: settings.timerVibration,
      });
    } catch {
      notifId = null;
    }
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
    // Edit (T-024) and past (T-055, spec 03.12) modes: rest timer disabled.
    if (useActiveWorkout.getState().mode !== 'live') return;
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
      await get().start({ workoutExerciseId, exerciseId: we.exerciseId, setNumber, totalS, exerciseName: resolveTimerExerciseName(we.exerciseId) });
      return;
    }
    const totalS = resolveTotalFor(we.exerciseId, workoutExerciseId);
    await get().start({ workoutExerciseId, exerciseId: we.exerciseId, setNumber, totalS, exerciseName: resolveTimerExerciseName(we.exerciseId) });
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
  // From `endsAt`, so a banner mounted mid-rest does not show the full duration for a second.
  const [remaining, setRemaining] = useState<number | null>(() => (active ? Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)) : null));
  useEffect(() => {
    if (!active) return;
    // G-057: the display is second-granular — tick once per second, no sub-second re-render.
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [active]);
  if (!active) return null;
  return remaining;
}

// H-022: « Effacer mes données » ends a running rest timer with its row.
registerWipeHook(() => useTimer.getState().skip());
