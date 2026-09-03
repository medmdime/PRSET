// Platform-selected adapter (ticket T-113). Static imports of `./ios` /
// `./android` are safe: the native SDKs themselves are loaded lazily inside
// each adapter, so Expo Go, web and bun tests always resolve to `noop`.

import { Platform } from 'react-native';

import { androidAdapter } from './android';
import { iosAdapter } from './ios';
import { noopAdapter } from './noop';
import type { HealthAdapter } from './types';

export type { HealthAdapter, HealthPermissionResult, HealthWeightPoint, HealthWorkoutInput } from './types';

let override: HealthAdapter | null = null;

/** Platform adapter: iOS → HealthKit, Android → Health Connect, else noop. */
export function getHealth(): HealthAdapter {
  if (override) return override;
  if (Platform.OS === 'ios') return iosAdapter;
  if (Platform.OS === 'android') return androidAdapter;
  return noopAdapter;
}

/** Test seam for `sync.test.ts` (a fake adapter, no native code). */
export function __setHealthAdapterForTests(adapter: HealthAdapter | null): void {
  override = adapter;
}
