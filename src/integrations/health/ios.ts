// iOS HealthKit adapter over the local `prset-healthkit` Expo module
// (ticket T-113: `modules/prset-healthkit/`).
//
// `react-native-health` 1.19.0 is gone (it calls `[RCTCallableJSModules
// setBridge:]`, removed in React Native 0.86 New Architecture); HealthKit is
// exposed directly through the Expo Modules API instead. Where the native
// module is missing (Expo Go, `bun test`, denied permissions) every method
// resolves the same unsupported values as the old stub, so the Health card
// shows the denied state and nothing crashes. Android (`android.ts`) and the
// pure sync logic (`sync.ts`) are unchanged.

import { loadPrsetHealthkit } from '../../../modules/prset-healthkit/src/index';
import type { HealthAdapter, HealthWeightPoint, HealthWorkoutInput } from './types';

export const iosAdapter: HealthAdapter = {
  isAvailable: async () => {
    try {
      const native = await loadPrsetHealthkit();
      return (await native?.isAvailable()) ?? false;
    } catch {
      return false;
    }
  },
  requestPermissions: async () => {
    try {
      const native = await loadPrsetHealthkit();
      return ((await native?.requestPermissions()) ?? false) ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  },
  writeWorkout: async (w: HealthWorkoutInput) => {
    try {
      const native = await loadPrsetHealthkit();
      if (!native) return null;
      return await native.writeWorkout(w.startedAt, w.endedAt, w.kcal, w.title);
    } catch {
      return null;
    }
  },
  readLatestWeight: async (): Promise<HealthWeightPoint | null> => {
    try {
      const native = await loadPrsetHealthkit();
      return (await native?.readLatestWeight()) ?? null;
    } catch {
      return null;
    }
  },
  writeWeight: async (kg: number, at: number) => {
    try {
      const native = await loadPrsetHealthkit();
      await native?.writeWeight(kg, at);
    } catch {
      // Best-effort: the local measurement stays canonical.
    }
  },
};
