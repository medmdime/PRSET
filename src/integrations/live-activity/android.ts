// Android surface (T-114, spec 03 §3.9).
//
// V1 ships WITHOUT notifee: `expo-notifications` alone cannot show a
// chronometer (`setUsesChronometer`), and `@notifee/react-native` (foreground
// service + `chronometerDirection: 'down'`, `timestamp: endsAt`, two
// `pressAction`s, headless task) is a new native dependency the guardrails
// forbid adding unverified. Like iOS (`ios.ts`), this factory accepts an
// optional future native implementation and falls back to noop, so T-016's
// notification remains the behaviour.

import type { TimerSurface } from './types';
import { createNoopSurface } from './noop';

export function createAndroidSurface(native?: TimerSurface | null): TimerSurface {
  return native ?? createNoopSurface();
}
