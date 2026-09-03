// Pure mapping + routing between the T-016 timer and an OS surface (T-114).
// No React Native imports: covered by `bridge.test.ts` under `bun test`.

import type { LiveActivityAction, LiveTimerState, TimerSurface } from './types';

/** The subset of the timer store's `TimerActive` the surface needs. */
export interface TimerActiveLike {
  endsAt: number;
  totalS: number;
  exerciseId: string;
  setNumber: number;
}

export function toLiveTimerState(active: TimerActiveLike, exerciseName: string, nextSetLabel: string): LiveTimerState {
  return { endsAt: active.endsAt, totalS: active.totalS, exerciseName, nextSetLabel };
}

/** Whole seconds left, never negative. */
export function remainingS(state: LiveTimerState, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
}

export function isExpired(state: LiveTimerState, now: number = Date.now()): boolean {
  return state.endsAt <= now;
}

/**
 * OS support gate. Below iOS 16.2 / Android 8 (API 26) the T-016 local
 * notification path stays the behaviour (ticket: "graceful degradation").
 */
export function isLiveActivitySupported(platform: { OS: string; Version: number | string }): boolean {
  const version = typeof platform.Version === 'string' ? parseFloat(platform.Version) : platform.Version;
  if (platform.OS === 'ios') return Number.isFinite(version) && (version as number) >= 16.2;
  if (platform.OS === 'android') return Number.isFinite(version as number) && (version as number) >= 26;
  return false;
}

export type SurfaceSync = 'started' | 'updated' | 'ended' | 'noop';

/**
 * Mirror one timer transition onto the surface:
 * null → state = start, state → null = end, changed `endsAt`/labels = update.
 * Never throws: a failing surface must not break the in-app timer.
 */
export async function syncTimerToSurface(
  prev: LiveTimerState | null,
  next: LiveTimerState | null,
  surface: TimerSurface,
): Promise<SurfaceSync> {
  try {
    if (prev == null && next == null) return 'noop';
    if (prev == null) {
      await surface.start(next as LiveTimerState);
      return 'started';
    }
    if (next == null) {
      await surface.end();
      return 'ended';
    }
    if (prev.endsAt !== next.endsAt || prev.exerciseName !== next.exerciseName || prev.nextSetLabel !== next.nextSetLabel) {
      await surface.update(next);
      return 'updated';
    }
    return 'noop';
  } catch {
    return 'noop';
  }
}

/** Route an OS action back into the timer store (`extend` = +15 s). */
export async function routeSurfaceAction(
  action: LiveActivityAction,
  handlers: { extend: () => void | Promise<void>; skip: () => void | Promise<void> },
): Promise<void> {
  if (action === 'extend') await handlers.extend();
  else await handlers.skip();
}
