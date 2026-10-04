// Typed JS API for the `prset-timer-notif` local Expo module (T-114).
//
// Same loader shape as the other local modules: the native code only exists
// in a prebuilt dev/client binary (`bunx expo prebuild`); under Expo Go,
// iOS, web, or `bun test` the loader resolves to null and
// `src/integrations/live-activity/android.ts` falls back to the noop surface
// (the T-016 local notification stays the behaviour). The dynamic
// `import('expo')` keeps this file side-effect free so pure `bun test`
// suites can import it.

export const PRSET_TIMER_NOTIF_MODULE_NAME = 'PrsetTimerNotif';

/**
 * Same contract as the iOS Live Activity module, so the shared TS mirror
 * layer (`src/integrations/live-activity/native.ts`) drives both platforms.
 */
export interface PrsetTimerNotifNative {
  isSupported: () => Promise<boolean>;
  start: (exerciseName: string, nextSetLabel: string, endsAt: number, totalS: number) => Promise<boolean>;
  update: (endsAt: number, totalS: number) => Promise<boolean>;
  end: () => Promise<boolean>;
  /** Atomically takes `{action: 'extend' | 'skip', at: number} | null`. */
  takeWidgetAction: () => Promise<{ action: string; at: number } | null>;
}

type ExpoRequire = (name: string) => PrsetTimerNotifNative | null;

async function loadExpoRequire(): Promise<ExpoRequire | null> {
  try {
    const expo = (await import('expo')) as unknown as {
      requireOptionalNativeModule?: ExpoRequire;
    };
    return expo.requireOptionalNativeModule ?? null;
  } catch {
    return null;
  }
}

let cached: PrsetTimerNotifNative | null | undefined;

/** Resolves the native module, or null where it is unavailable. Never throws. */
export async function loadPrsetTimerNotif(): Promise<PrsetTimerNotifNative | null> {
  if (cached !== undefined) return cached;
  try {
    const requireOptional = await loadExpoRequire();
    cached = requireOptional?.(PRSET_TIMER_NOTIF_MODULE_NAME) ?? null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Test hook: forget the cached module so the next load re-resolves. */
export function resetPrsetTimerNotifCache(): void {
  cached = undefined;
}
