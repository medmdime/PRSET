// iOS surface (T-114, spec 03 §3.9).
//
// V1 ships WITHOUT a bundled ActivityKit widget extension: `expo-live-activity`
// is unverified on SDK 57 (unknown `Text(timerInterval:)` countdown support and
// config-plugin behaviour) and a hand-written Swift extension via
// `@bacons/apple-targets` (+ App Intents for the +15 s / Passer buttons, +
// `group.app.prset.mobile` suite) is ~1 week of native work that spec
// `14-architecture.md` §14.7 explicitly marks postponable. Adding either
// package now would also break the "no new dependency" guardrail.
//
// So this factory accepts an optional future native implementation and falls
// back to the noop surface: T-016's local notification stays the behaviour and
// nothing orphans. When the widget lands, pass it here — `select.ts` needs no
// change.

import type { TimerSurface } from './types';
import { createNoopSurface } from './noop';

export function createIosSurface(native?: TimerSurface | null): TimerSurface {
  return native ?? createNoopSurface();
}
