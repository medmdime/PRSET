// Logger overlay snap helper (I-001, spec 03 §3.2/§3.7). Pure.
// The overlay is one modal component with two states: mini (0, a floating
// card above the tab bar) and full (1, full-screen). `position` is the live
// `progress` shared value (0..1, possibly overshot past the ends while the
// finger drags); `velocity` is the gesture's Y velocity in pt/s (negative =
// fling up towards full). A fast fling always wins over the position.

/** Y velocity (pt/s) past which a fling decides the snap regardless of position. */
export const OVERLAY_FLING_VELOCITY = 500;

/** Snap the overlay progress to mini (0) or full (1) on release. */
export function snapProgress(position: number, velocity: number): 0 | 1 {
  'worklet';
  if (velocity <= -OVERLAY_FLING_VELOCITY) return 1;
  if (velocity >= OVERLAY_FLING_VELOCITY) return 0;
  return position >= 0.5 ? 1 : 0;
}
