// iOS HealthKit adapter — stubbed as unsupported (ticket T-113 blocked).
//
// `react-native-health` 1.19.0 calls `[RCTCallableJSModules setBridge:]` in
// `RCTAppleHealthKit.m` (line 844), an API removed in React Native 0.86 with
// the New Architecture, and the library has no newer version. The package is
// therefore removed; this stub keeps the `HealthAdapter` seam intact so the
// Health card on iOS shows the unsupported/denied state and nothing crashes.
// Android (`android.ts`) and the pure sync logic (`sync.ts`) are unchanged.

import type { HealthAdapter, HealthWeightPoint, HealthWorkoutInput } from './types';

export const iosAdapter: HealthAdapter = {
  isAvailable: async () => false,
  requestPermissions: async () => 'denied',
  writeWorkout: async (_w: HealthWorkoutInput) => null,
  readLatestWeight: async (): Promise<HealthWeightPoint | null> => null,
  writeWeight: async (_kg: number, _at: number) => {},
};
