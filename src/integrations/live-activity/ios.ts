// iOS surface (H-010, spec 03 §3.9).
//
// `createIosSurface` keeps its T-114 contract (injected native or noop) so
// existing tests and callers are unaffected. `createManagedIosSurface` is what
// the app uses: it loads `prset-live-activity` asynchronously, buffers a
// start/update that arrives before the load settles (a JS `import('expo')`
// takes milliseconds at boot), replays it onto the debounced native surface,
// and otherwise keeps the T-114 mirror layer — the T-016 local notification
// stays the behaviour under Expo Go, on old iOS, or when the user disabled
// Live Activities. Never throws into the timer.

import { loadPrsetLiveActivity, type PrsetLiveActivityNative } from '../../../modules/prset-live-activity/src/index';
import { createNativeSurface, isNativeModuleAvailable, type DebounceClock, type NativeSurface } from './native';
import { createNoopSurface } from './noop';
import type { LiveTimerState, TimerSurface } from './types';

export function createIosSurface(native?: TimerSurface | null): TimerSurface {
  return native ?? createNoopSurface();
}

export type NativeLoader = () => Promise<PrsetLiveActivityNative | null>;

/** The native `isSupported()` gate (OS 16.2+, activities enabled). Never throws. */
async function checkSupported(mod: PrsetLiveActivityNative): Promise<boolean> {
  try {
    return await mod.isSupported();
  } catch {
    return false;
  }
}

export function createManagedIosSurface(
  loader: NativeLoader = loadPrsetLiveActivity,
  clock?: DebounceClock,
): TimerSurface {
  const fallback = createNoopSurface();
  let native: NativeSurface | null = null;
  let settled = false;
  let buffered: LiveTimerState | null = null;

  void loader().then(
    async (mod) => {
      settled = true;
      if (mod !== null && isNativeModuleAvailable(mod) && (await checkSupported(mod))) {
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
      if (!settled) buffered = state;
      return fallback.start(state);
    },
    update: (state) => {
      if (native) return native.update(state);
      if (!settled) buffered = state;
      return fallback.update(state);
    },
    end: () => {
      buffered = null;
      if (native) return native.end();
      return fallback.end();
    },
    onAction: (cb) => fallback.onAction(cb),
  };
}
