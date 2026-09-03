// iOS adapter over `react-native-health` 1.19.0 (Apple HealthKit).
// Method shapes verified in node_modules/react-native-health/{index.d.ts,
// RCTAppleHealthKit/RCTAppleHealthKit+Utils.m}: callback style
// `(options, (err, result) => …)`, weight unit `'kg'`, energy unit
// `'calorie'` = small calorie (×1000 for kcal), workout type
// `'TraditionalStrengthTraining'`, permissions `'BodyMass'` + `'Workout'`.
//
// The package is dev-build-only, so it is loaded lazily: without the native
// module every method throws and the sync layer treats it as unavailable.

import type { HealthAdapter, HealthPermissionResult, HealthWeightPoint, HealthWorkoutInput } from './types';

type CallbackFn = (options: Record<string, unknown>, callback: (err: unknown, result: unknown) => void) => void;

interface AppleHealthKitModule {
  isAvailable(callback: (err: unknown, available: unknown) => void): void;
  initHealthKit(options: unknown, callback: (err: unknown, result: unknown) => void): void;
  saveWorkout?: CallbackFn;
  getLatestWeight?: CallbackFn;
  saveWeight?: CallbackFn;
}

async function loadModule(): Promise<AppleHealthKitModule> {
  // Literal dynamic import: Metro can bundle the (installed) package while
  // bun tests / Expo Go never execute this path (fake or noop adapter).
  const mod = (await import('react-native-health')) as unknown as { default?: AppleHealthKitModule };
  const kit = mod.default;
  if (!kit || typeof kit.isAvailable !== 'function' || typeof kit.initHealthKit !== 'function') {
    throw new Error('Apple HealthKit module missing');
  }
  return kit;
}

function callNative(fn: CallbackFn, options: Record<string, unknown>): Promise<unknown> {
  return new Promise((resolve, reject) => {
    try {
      fn(options, (err: unknown, result: unknown) => {
        if (err) reject(err instanceof Error ? err : new Error(String(err)));
        else resolve(result);
      });
    } catch (e) {
      reject(e instanceof Error ? e : new Error(String(e)));
    }
  });
}

function asWeightPoint(result: unknown): HealthWeightPoint | null {
  if (!result || typeof result !== 'object') return null;
  const r = result as { value?: unknown; startDate?: unknown };
  if (typeof r.value !== 'number' || !(r.value > 0)) return null;
  const at = typeof r.startDate === 'string' ? Date.parse(r.startDate) : NaN;
  return { kg: r.value, at: Number.isNaN(at) ? Date.now() : at };
}

export const iosAdapter: HealthAdapter = {
  isAvailable: async () => {
    try {
      const kit = await loadModule();
      const available = await new Promise<boolean>((resolve) => {
        try {
          kit.isAvailable((_err: unknown, result: unknown) => resolve(result === true));
        } catch {
          resolve(false);
        }
      });
      return available;
    } catch {
      return false;
    }
  },

  requestPermissions: async (): Promise<HealthPermissionResult> => {
    try {
      const kit = await loadModule();
      await callNative(kit.initHealthKit.bind(kit) as CallbackFn, {
        permissions: {
          // Spec 09: workouts + body mass only, nothing else.
          read: ['BodyMass'],
          write: ['BodyMass', 'Workout'],
        },
      });
      return 'granted';
    } catch {
      return 'denied';
    }
  },

  writeWorkout: async (w: HealthWorkoutInput) => {
    const kit = await loadModule();
    if (typeof kit.saveWorkout !== 'function') throw new Error('saveWorkout missing');
    const options: Record<string, unknown> = {
      type: 'TraditionalStrengthTraining',
      startDate: new Date(w.startedAt).toISOString(),
      endDate: new Date(Math.max(w.endedAt, w.startedAt + 1000)).toISOString(),
    };
    if (w.kcal != null && w.kcal > 0) {
      // 'calorie' is the small calorie in RCTAppleHealthKit+Utils.m.
      options['energyBurned'] = Math.round(w.kcal * 1000);
      options['energyBurnedUnit'] = 'calorie';
    }
    const id = await callNative(kit.saveWorkout.bind(kit), options);
    return typeof id === 'string' && id.length > 0 ? id : null;
  },

  readLatestWeight: async () => {
    const kit = await loadModule();
    if (typeof kit.getLatestWeight !== 'function') throw new Error('getLatestWeight missing');
    const result = await callNative(kit.getLatestWeight.bind(kit), { unit: 'kg' });
    return asWeightPoint(result);
  },

  writeWeight: async (kg: number, at: number) => {
    const kit = await loadModule();
    if (typeof kit.saveWeight !== 'function') throw new Error('saveWeight missing');
    const iso = new Date(at).toISOString();
    await callNative(kit.saveWeight.bind(kit), { value: kg, unit: 'kg', startDate: iso, endDate: iso });
  },
};
