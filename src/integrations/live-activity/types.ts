// OS timer surface contract (T-114, spec 03 §3.9).
//
// A "surface" mirrors the T-016 rest timer (`src/store/timer.ts`) to the OS:
// iOS Live Activity (lock screen + Dynamic Island) or an Android persistent
// notification. Everything degrades to the T-016 local notification when the
// surface is unavailable — see `noop.ts`, `ios.ts`, `android.ts`.

/** What the OS shows. The countdown is native: the OS counts down to `endsAt`. */
export interface LiveTimerState {
  /** Epoch ms the rest ends (the native countdown target). */
  endsAt: number;
  /** Total rest seconds (for the native progress ring/bar). */
  totalS: number;
  /** Exercise display name, e.g. "Développé couché". */
  exerciseName: string;
  /** Next-set label, e.g. "Série 3 · 80 × 8" (`timer.nextSet`). */
  nextSetLabel: string;
}

/** OS actions routed back into the timer store (`extend` = +15 s). */
export type LiveActivityAction = 'extend' | 'skip';

export interface TimerSurface {
  start: (s: LiveTimerState) => Promise<void>;
  update: (s: LiveTimerState) => Promise<void>;
  end: () => Promise<void>;
  /** Subscribe to OS actions; returns an unsubscribe function. */
  onAction: (cb: (a: LiveActivityAction) => void) => () => void;
}
