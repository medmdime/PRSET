// Picks the OS surface for the current device (H-010, was T-114). On
// iOS ≥ 16.2 the managed surface loads `prset-live-activity` and goes native;
// on Android 8+ the managed surface loads `prset-timer-notif` (persistent
// notification with a native countdown chronometer) and goes native,
// degrading to the T-016 local notification wherever the module is missing
// (Expo Go, old OS, activities disabled / notifications revoked).

import { Platform } from 'react-native';

import { createManagedAndroidSurface } from './android';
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
  else if (Platform.OS === 'android') cached = createManagedAndroidSurface();
  else cached = createNoopSurface();
  return cached;
}
