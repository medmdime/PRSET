// Picks the OS surface for the current device (T-114). The native
// implementations are not bundled in V1 (`ios.ts`, `android.ts`), so on a
// supported OS this still resolves to a noop surface and T-016's local
// notification remains — while unsupported OS versions always get noop.

// Picks the OS surface for the current device (H-010, was T-114). On
// iOS ≥ 16.2 the managed surface loads `prset-live-activity` and goes native,
// degrading to the T-016 local notification wherever the module is missing
// (Expo Go, old iOS, activities disabled). Android keeps the T-016
// notification (notifee refused as a new native dep, per T-114).

import { Platform } from 'react-native';

import { createAndroidSurface } from './android';
import { isLiveActivitySupported } from './bridge';
import { createManagedIosSurface } from './ios';
import { createNoopSurface } from './noop';
import type { TimerSurface } from './types';

let cached: TimerSurface | null = null;

export function getTimerSurface(): TimerSurface {
  if (cached) return cached;
  const supported = isLiveActivitySupported({ OS: Platform.OS, Version: Platform.Version });
  if (!supported) cached = createNoopSurface();
  else if (Platform.OS === 'ios') cached = createManagedIosSurface();
  else if (Platform.OS === 'android') cached = createAndroidSurface();
  else cached = createNoopSurface();
  return cached;
}
