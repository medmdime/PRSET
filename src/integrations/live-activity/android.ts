// Android surface (T-114, spec 03 §3.9): a persistent notification with a
// native countdown chronometer plus +15 s / Passer actions, backed by the
// local `prset-timer-notif` Expo module (`modules/prset-timer-notif/`).
//
// `createAndroidSurface` keeps its T-114 contract (injected native or noop)
// so existing tests and callers are unaffected. `createManagedAndroidSurface`
// is what the app uses: it loads the module asynchronously, buffers a start
// that arrives before the load settles, replays it onto the shared debounced
// native surface (`native.ts`, same one driving iOS), and polls
// `takeWidgetAction` for notification taps while a subscriber exists.
// Everywhere the module is missing (Expo Go, old Android) the T-016 local
// notification remains the behaviour. Never throws into the timer.

import { loadPrsetTimerNotif, type PrsetTimerNotifNative } from '../../../modules/prset-timer-notif/src/index';
import { routeSurfaceAction } from './bridge';
import {
  createNativeSurface,
  isFreshWidgetAction,
  isNativeModuleAvailable,
  parseWidgetAction,
  type DebounceClock,
  type NativeSurface,
} from './native';
import { createNoopSurface } from './noop';
import type { LiveActivityAction, LiveTimerState, TimerSurface } from './types';

export function createAndroidSurface(native?: TimerSurface | null): TimerSurface {
  return native ?? createNoopSurface();
}

export type AndroidNativeLoader = () => Promise<PrsetTimerNotifNative | null>;

const ACTION_POLL_MS = 2000;

/** The native `isSupported()` gate (Android 8+). Never throws. */
async function checkSupported(mod: PrsetTimerNotifNative): Promise<boolean> {
  try {
    return await mod.isSupported();
  } catch {
    return false;
  }
}

export function createManagedAndroidSurface(
  loader: AndroidNativeLoader = loadPrsetTimerNotif,
  clock?: DebounceClock,
): TimerSurface {
  const fallback = createNoopSurface();
  let native: NativeSurface | null = null;
  let nativeMod: PrsetTimerNotifNative | null = null;
  let settled = false;
  let buffered: LiveTimerState | null = null;
  let lastAppliedAt: number | null = null;
  const subscribers = new Set<(a: LiveActivityAction) => void>();
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function pollOnce(): Promise<void> {
    if (subscribers.size === 0 || nativeMod === null) return;
    let raw: unknown = null;
    try {
      raw = await nativeMod.takeWidgetAction();
    } catch {
      return;
    }
    const action = parseWidgetAction(raw);
    if (action === null || !isFreshWidgetAction(action, lastAppliedAt)) return;
    lastAppliedAt = action.at;
    for (const cb of subscribers) {
      try {
        cb(action.action);
      } catch {
        // One bad subscriber must not break the others.
      }
    }
  }

  function ensurePolling(): void {
    if (pollTimer !== null) return;
    pollTimer = setInterval(() => {
      void pollOnce();
    }, ACTION_POLL_MS);
  }

  function maybeStopPolling(): void {
    if (subscribers.size === 0 && pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  void loader().then(
    async (mod) => {
      settled = true;
      if (mod !== null && isNativeModuleAvailable(mod) && (await checkSupported(mod))) {
        // `createNativeSurface` only touches start/update/end, whose shapes
        // match the iOS module; actions poll the module directly.
        nativeMod = mod;
        native = createNativeSurface(mod, clock);
        if (buffered !== null) {
          const replay = buffered;
          buffered = null;
          void native.start(replay);
        }
      } else {
        buffered = null;
      }
    },
    () => {
      settled = true;
      buffered = null;
    },
  );

  return {
    start: (state) => {
      if (native) return native.start(state);
      if (!settled) {
        buffered = state;
        return Promise.resolve();
      }
      return fallback.start(state);
    },
    update: (state) => {
      if (native) return native.update(state);
      if (!settled) {
        buffered = state;
        return Promise.resolve();
      }
      return fallback.update(state);
    },
    end: () => {
      buffered = null;
      if (native) return native.end();
      return fallback.end();
    },
    onAction: (cb) => {
      subscribers.add(cb);
      ensurePolling();
      return () => {
        subscribers.delete(cb);
        maybeStopPolling();
      };
    },
  };
}

/** Shared by the hook layer: routes a polled action into the timer store. */
export async function handleAndroidAction(
  action: LiveActivityAction,
  handlers: { extend: () => void | Promise<void>; skip: () => void | Promise<void> },
): Promise<void> {
  await routeSurfaceAction(action, handlers);
}
