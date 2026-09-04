// Typed JS API for the `prset-live-activity` local Expo module (H-010).
//
// The native module only exists in a prebuilt dev/client binary (`bunx expo
// prebuild` + EAS `preview`); under Expo Go, web, or `bun test` the loader
// resolves to null and the T-114 mirror layer (T-016 local notification)
// stays the behaviour. The dynamic `import('expo')` keeps this file
// side-effect free so pure `bun test` suites can import it.

export const PRSET_LIVE_ACTIVITY_MODULE_NAME = 'PrsetLiveActivity';
export const PRSET_LIVE_ACTIVITY_APP_GROUP = 'group.app.prset.mobile';

/** Subset of the native module the TS mirror layer needs. */
export interface PrsetLiveActivityNative {
  isSupported: () => Promise<boolean>;
  start: (exerciseName: string, nextSetLabel: string, endsAt: number, totalSeconds: number) => Promise<boolean>;
  update: (endsAt: number, totalSeconds: number) => Promise<boolean>;
  end: () => Promise<boolean>;
  /** Atomically takes `{action: 'extend' | 'skip', at: number} | null`. */
  takeWidgetAction: () => Promise<{ action: string; at: number } | null>;
}

type ExpoRequire = (name: string) => PrsetLiveActivityNative | null;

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

let cached: PrsetLiveActivityNative | null | undefined;

/** Resolves the native module, or null where it is unavailable. Never throws. */
export async function loadPrsetLiveActivity(): Promise<PrsetLiveActivityNative | null> {
  if (cached !== undefined) return cached;
  try {
    const requireOptional = await loadExpoRequire();
    cached = requireOptional?.(PRSET_LIVE_ACTIVITY_MODULE_NAME) ?? null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Test hook: forget the cached module so the next load re-resolves. */
export function resetPrsetLiveActivityCache(): void {
  cached = undefined;
}
