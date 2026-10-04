// Inventory of optional native modules (K-005).
//
// A phone whose dev client predates a native module throws « tried to access
// a native module that doesn't exist » at the first unguarded access. Every
// probe below throws when its module is unavailable and does nothing
// otherwise, so `missingNativeModules()` never throws and the `__DEV__`
// banner (`src/components/dev/NativeModulesBanner.tsx`) can name what the
// dev client is missing. Runtime fallbacks (mmkv, haptics) also call
// `reportMissingNativeModule()` when they actually hit a missing module, so
// the banner reflects real failures too — not just `require()` probing.

export const KNOWN_NATIVE_MODULES = [
  'react-native-mmkv',
  'PrsetLiveActivity',
  'expo-blur',
  'expo-haptics',
  'expo-image',
] as const;

export type NativeModuleName = (typeof KNOWN_NATIVE_MODULES)[number];

/** Throws when the module is unavailable, returns otherwise. */
export type NativeModuleProbe = () => void;

export type NativeModuleProbes = Partial<Record<NativeModuleName, NativeModuleProbe>>;

/** Modules that reported a real failure at runtime (mmkv/haptics fallbacks). */
const reported = new Set<string>();

/** Records a module that failed at runtime so the dev banner can name it. Never throws. */
export function reportMissingNativeModule(name: string): void {
  reported.add(name);
}

/** Runtime-reported missing modules, in first-report order. */
export function reportedMissingNativeModules(): string[] {
  return [...reported];
}

/** Test hook: forget runtime reports so the next probe re-resolves. */
export function resetReportedNativeModules(): void {
  reported.clear();
}

function probeMmkv(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('react-native-mmkv') as { createMMKV?: unknown };
  if (typeof mod.createMMKV !== 'function') throw new Error('react-native-mmkv has no createMMKV');
}

function probeLiveActivity(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const expo = require('expo') as { requireOptionalNativeModule?: (name: string) => unknown };
  const mod = expo.requireOptionalNativeModule?.('PrsetLiveActivity') ?? null;
  if (mod === null) throw new Error('PrsetLiveActivity is not installed in this dev client');
}

// Metro needs literal module names (a dynamic require with a variable is a
// TransformError at bundle time), hence one static probe per package.
function probeExpoBlur(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('expo-blur') as unknown;
  if (mod === null || mod === undefined) throw new Error('expo-blur resolved to null');
}

function probeExpoHaptics(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('expo-haptics') as unknown;
  if (mod === null || mod === undefined) throw new Error('expo-haptics resolved to null');
}

function probeExpoImage(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('expo-image') as unknown;
  if (mod === null || mod === undefined) throw new Error('expo-image resolved to null');
}

export const defaultNativeModuleProbes: Record<NativeModuleName, NativeModuleProbe> = {
  'react-native-mmkv': probeMmkv,
  PrsetLiveActivity: probeLiveActivity,
  'expo-blur': probeExpoBlur,
  'expo-haptics': probeExpoHaptics,
  'expo-image': probeExpoImage,
};

/** Modules that exist on one platform only; they are never "missing" on the other. */
const PLATFORM_ONLY: Partial<Record<NativeModuleName, 'ios' | 'android'>> = {
  PrsetLiveActivity: 'ios',
};

/**
 * The probes that make sense on a platform: the default set without the
 * modules that only exist on the other one (the Live Activity module is
 * iOS-only, so an Android build must not be told to rebuild for it).
 */
export function nativeModuleProbesFor(platform: string, probes: NativeModuleProbes = defaultNativeModuleProbes): NativeModuleProbes {
  const out: NativeModuleProbes = {};
  for (const name of KNOWN_NATIVE_MODULES) {
    const only = PLATFORM_ONLY[name];
    if (only && only !== platform) continue;
    if (probes[name]) out[name] = probes[name];
  }
  return out;
}

/**
 * Names of the native modules missing from this build, in
 * `KNOWN_NATIVE_MODULES` order. Never throws: a throwing probe counts as
 * missing, and runtime reports are unioned in.
 */
export function missingNativeModules(probes: NativeModuleProbes = defaultNativeModuleProbes): string[] {
  const missing: string[] = [];
  for (const name of KNOWN_NATIVE_MODULES) {
    const probe = probes[name];
    if (!probe) continue;
    try {
      probe();
    } catch {
      missing.push(name);
    }
  }
  for (const name of reported) {
    if (!missing.includes(name)) missing.push(name);
  }
  return missing;
}
