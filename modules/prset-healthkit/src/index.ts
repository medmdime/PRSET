// Typed JS API for the `prset-healthkit` local Expo module (T-113).
//
// Same loader shape as `modules/prset-live-activity/src/index.ts`: the native
// module only exists in a prebuilt dev/client binary (`bunx expo prebuild`);
// under Expo Go, web, Android, or `bun test` the loader resolves to null and
// `src/integrations/health/ios.ts` falls back to the unsupported state. The
// dynamic `import('expo')` keeps this file side-effect free so pure `bun
// test` suites can import it.

export const PRSET_HEALTHKIT_MODULE_NAME = 'PrsetHealthkit';

/** Subset of the native module the health adapter needs. */
export interface PrsetHealthkitNative {
  isAvailable: () => Promise<boolean>;
  requestPermissions: () => Promise<boolean>;
  writeWorkout: (startedAt: number, endedAt: number, kcal: number | null, title: string) => Promise<string | null>;
  readLatestWeight: () => Promise<{ kg: number; at: number } | null>;
  writeWeight: (kg: number, at: number) => Promise<boolean>;
}

type ExpoRequire = (name: string) => PrsetHealthkitNative | null;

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

let cached: PrsetHealthkitNative | null | undefined;

/** Resolves the native module, or null where it is unavailable. Never throws. */
export async function loadPrsetHealthkit(): Promise<PrsetHealthkitNative | null> {
  if (cached !== undefined) return cached;
  try {
    const requireOptional = await loadExpoRequire();
    cached = requireOptional?.(PRSET_HEALTHKIT_MODULE_NAME) ?? null;
  } catch {
    cached = null;
  }
  return cached;
}

/** Test hook: forget the cached module so the next load re-resolves. */
export function resetPrsetHealthkitCache(): void {
  cached = undefined;
}
