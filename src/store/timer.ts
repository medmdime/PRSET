import { useLayoutEffect, useState } from 'react';
import { create } from 'zustand';

import { db } from '@/db/client';
import { getExercisePrefs, listCustomExercises } from '@/db/repo/exercises';
import { resolveExercise } from '@/catalog/index';
import { resolveRestDuration } from '@/domain/rest-duration';
import { adjustRest, remainingSeconds } from '@/domain/timer-ring';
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

/** Last exercise name resolved for a notification: ±15 s on the same rest does not query it again. */
let nameCache: { exerciseId: string; name: string } | null = null;

function timerExerciseName(exerciseId: string): string {
  if (nameCache?.exerciseId !== exerciseId) nameCache = { exerciseId, name: resolveTimerExerciseName(exerciseId) };
  return nameCache.name;
}

/** The end-of-rest notification the system holds right now, and the rest it was scheduled for. */
let held: { id: string | null; endsAt: number; startedAt: number } | null = null;
let notificationQueue: Promise<void> = Promise.resolve();

/**
 * Brings the system notification in line with the store: cancels the one held
 * and schedules one for the current end time. Always called AFTER the state
 * has changed, never before — the interface does not wait for it.
 *
 * The calls run one after the other, and each reads the store when its turn
 * comes: five quick taps on +15 s cancel and schedule once, for the last end time.
 */
function syncEndNotification(): Promise<void> {
  notificationQueue = notificationQueue.then(async () => {
    const active = useTimer.getState().active;
    if (held && active && held.endsAt === active.endsAt && held.startedAt === active.startedAt) return;
    const previous = held?.id ?? null;
    held = null;
    if (previous) await cancel(previous);
    if (!active) return;
    const settings = getSettings();
    // G-068: a native-module failure (e.g. the RN PushNotificationIOS getter
    // throwing inside metroRequire) must never take the logger down — the
    // in-app timer runs on without the system notification.
    let id: string | null = null;
    try {
      id = await scheduleTimerEnd({
        fireAt: active.endsAt,
        title: i18n.t('workout.timer.notificationTitle'),
        body: notificationBody(timerExerciseName(active.exerciseId), active.setNumber),
        sound: settings.timerSound,
        vibrate: settings.timerVibration,
      });
    } catch {
      id = null;
    }
    held = { id, endsAt: active.endsAt, startedAt: active.startedAt };
    // Still the same rest (moved or not): it remembers the notification that is scheduled for it.
    const current = useTimer.getState().active;
    if (current && current.startedAt === active.startedAt && current.notifId !== id) {
      const next: TimerActive = { ...current, notifId: id };
      save(next);
      useTimer.setState({ active: next });
    }
  });
  return notificationQueue;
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
      held = null;
      save(null);
      set({ active: null });
      return;
    }
    // The notification of a previous launch is still scheduled: it is the one held.
    if (!held && active.notifId) held = { id: active.notifId, endsAt: active.endsAt, startedAt: active.startedAt };
    set({ active });
    // Killed before its notification was scheduled: schedule it now.
    if (!held) void syncEndNotification();
  },
  start: async ({ workoutExerciseId, exerciseId, setNumber, totalS, exerciseName }) => {
    // Past mode (T-055, spec 03.12): rest timer disabled, like edit mode.
    if (useActiveWorkout.getState().mode !== 'live') return;
    const now = Date.now();
    // The state first, on the tick of the press: the banner is there on the
    // next frame. The system notification follows (`syncEndNotification`).
    const next: TimerActive = { endsAt: now + totalS * 1000, totalS, workoutExerciseId, exerciseId, setNumber, notifId: null, startedAt: now };
    if (exerciseName) nameCache = { exerciseId, name: exerciseName };
    save(next);
    set({ active: next });
    await syncEndNotification();
  },
  adjust: async (deltaS) => {
    const { active } = get();
    if (!active) return;
    // Pure and synchronous (`adjustRest`): label and ring move on the frame of
    // the press. Re-scheduling the notification is two native round trips and
    // must not stand between the press and the state.
    const moved = adjustRest(active, deltaS, Date.now());
    if (moved === active) return;
    const next: TimerActive = { ...active, endsAt: moved.endsAt, totalS: moved.totalS };
    save(next);
    set({ active: next });
    await syncEndNotification();
  },
  skip: async () => {
    if (!get().active) return;
    save(null);
    set({ active: null });
    await syncEndNotification();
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
    if (!get().active) return;
    save(null);
    set({ active: null });
    await syncEndNotification();
  },
}));

/**
 * Seconds left on the running rest (null when none), for a label.
 *
 * Read from `endsAt`, never counted: the value is recomputed the moment the
 * timer changes (±15 s shows at once, not at the next tick), and the wake-ups
 * are aligned on the changes of the displayed second. Only the component that
 * calls this re-renders, once per second.
 */
export function useTimerRemaining(): number | null {
  const endsAt = useTimer((s) => s.active?.endsAt ?? null);
  const [shown, setShown] = useState<{ endsAt: number; remaining: number } | null>(() =>
    endsAt == null ? null : { endsAt, remaining: remainingSeconds(endsAt, Date.now()) },
  );
  // Layout effect: a change of `endsAt` is on screen in the same frame as the press that caused it.
  useLayoutEffect(() => {
    if (endsAt == null) return;
    let id: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      const left = endsAt - Date.now();
      setShown({ endsAt, remaining: remainingSeconds(endsAt, Date.now()) });
      // Next wake-up when the displayed second changes (a timer that is due while the app was away fires on return).
      if (left > 0) id = setTimeout(show, left % 1000 || 1000);
    };
    show();
    return () => clearTimeout(id);
  }, [endsAt]);
  // Between a change of `endsAt` and the layout effect above, `shown` is one render old; that render is never painted.
  return endsAt == null || !shown ? null : shown.remaining;
}

// H-022: « Effacer mes données » ends a running rest timer with its row.
registerWipeHook(() => useTimer.getState().skip());
