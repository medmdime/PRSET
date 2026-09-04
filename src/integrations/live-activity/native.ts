// Native Live Activity decision logic + debounced surface (H-010).
//
// Pure TypeScript (no React Native imports) so `bun test` covers it:
// - `selectSurfaceKind`: the "when `isSupported()`" gate — iOS ≥ 16.2 with a
//   well-formed native module goes native, everything else stays on the T-114
//   mirror layer (T-016 local notification).
// - `createNativeSurface`: maps `TimerSurface` onto the Expo module. ActivityKit
//   throttles updates, and the countdown ticks natively from `endsAt`, so
//   updates are trailing-edge debounced (`NATIVE_UPDATE_DEBOUNCE_MS`); start/end
//   are immediate. A label change mid-rest restarts the activity because the
//   native `update` only carries `endsAt`/`totalSeconds`.
// - `parseWidgetAction` / `isFreshWidgetAction`: interpret the `{action, at}`
//   dict the widget App Intents drop in the App Group suite (each tap applies
//   once; stale taps are ignored).

import type { PrsetLiveActivityNative } from '../../../modules/prset-live-activity/src/index';
import { isLiveActivitySupported } from './bridge';
import type { LiveActivityAction, LiveTimerState, TimerSurface } from './types';

export type SurfaceKind = 'native' | 'mirror';

export function isNativeModuleAvailable(native: unknown): native is PrsetLiveActivityNative {
  if (typeof native !== 'object' || native === null) return false;
  const record = native as Record<string, unknown>;
  return (['isSupported', 'start', 'update', 'end', 'takeWidgetAction'] as const).every(
    (key) => typeof record[key] === 'function',
  );
}

export function selectSurfaceKind(
  os: string,
  version: number | string,
  native: unknown,
): SurfaceKind {
  if (os !== 'ios') return 'mirror';
  if (!isLiveActivitySupported({ OS: os, Version: version })) return 'mirror';
  return isNativeModuleAvailable(native) ? 'native' : 'mirror';
}

export interface WidgetAction {
  action: LiveActivityAction;
  at: number;
}

export function parseWidgetAction(raw: unknown): WidgetAction | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { action, at } = raw as { action?: unknown; at?: unknown };
  if ((action === 'extend' || action === 'skip') && typeof at === 'number' && Number.isFinite(at)) {
    return { action, at };
  }
  return null;
}

/** Applies once: rejects already-applied and older-than-`maxAgeMs` taps. */
export function isFreshWidgetAction(
  action: WidgetAction,
  lastAppliedAt: number | null,
  now: number = Date.now(),
  maxAgeMs: number = 5 * 60 * 1000,
): boolean {
  if (lastAppliedAt !== null && action.at <= lastAppliedAt) return false;
  return now - action.at <= maxAgeMs;
}

export const NATIVE_UPDATE_DEBOUNCE_MS = 1500;

export interface DebounceClock {
  now: () => number;
  schedule: (fn: () => void, ms: number) => void;
}

export interface NativeSurface extends TimerSurface {
  dispose: () => void;
}

function swallow(promise: Promise<unknown>): void {
  promise.catch(() => {});
}

function safely(call: () => Promise<unknown>): void {
  try {
    swallow(call());
  } catch {
    // A failing native module must never break the in-app timer.
  }
}

export function createNativeSurface(native: PrsetLiveActivityNative, clock?: DebounceClock): NativeSurface {
  const schedule = clock?.schedule ?? ((fn, ms) => setTimeout(fn, ms));
  let generation = 0;
  let disposed = false;
  let pending: LiveTimerState | null = null;
  let started = false;
  let lastExerciseName: string | null = null;
  let lastNextSetLabel: string | null = null;

  function flush(gen: number): void {
    if (disposed || gen !== generation) return;
    const state = pending;
    pending = null;
    if (state === null || !started) return;
    safely(() => native.update(state.endsAt, state.totalS));
  }

  function startNow(state: LiveTimerState): void {
    generation += 1;
    pending = null;
    started = true;
    lastExerciseName = state.exerciseName;
    lastNextSetLabel = state.nextSetLabel;
    safely(() => native.start(state.exerciseName, state.nextSetLabel, state.endsAt, state.totalS));
  }

  return {
    start: (state) => {
      if (disposed) return Promise.resolve();
      startNow(state);
      return Promise.resolve();
    },
    update: (state) => {
      if (disposed || !started) return Promise.resolve();
      const labelsChanged = state.exerciseName !== lastExerciseName || state.nextSetLabel !== lastNextSetLabel;
      if (labelsChanged) {
        // The native update carries no labels: restart so the island shows them.
        safely(() => native.end());
        startNow(state);
        return Promise.resolve();
      }
      pending = state;
      const gen = generation;
      schedule(() => flush(gen), NATIVE_UPDATE_DEBOUNCE_MS);
      return Promise.resolve();
    },
    end: () => {
      generation += 1;
      pending = null;
      started = false;
      lastExerciseName = null;
      lastNextSetLabel = null;
      if (!disposed) safely(() => native.end());
      return Promise.resolve();
    },
    onAction: () => () => {
      // Widget taps arrive via App Group polling (`use-widget-actions.ts`),
      // not via native events.
    },
    dispose: () => {
      disposed = true;
      generation += 1;
      pending = null;
    },
  };
}
