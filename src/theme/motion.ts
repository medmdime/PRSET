// Spring helpers (spec 11.7). Never `withTiming(300)` on anything the finger touches.
//
//   translateY.value = withSpring(0, spring('sheet'));
//   scale.value = withSpring(1, spring('slam'));
//
// `reduceMotion` (AccessibilityInfo.isReduceMotionEnabled) → short fade, no bounce.

import { Easing, ReduceMotion, type WithSpringConfig } from 'react-native-reanimated';

import { SESSION_SHEET_SPRING, SPRINGS } from './tokens';

export type SpringName = keyof typeof SPRINGS;

/** Duration-based spring overrides (Reanimated's "duration + dampingRatio" form). */
export interface SpringOverrides {
  duration?: number;
  dampingRatio?: number;
  velocity?: number;
  overshootClamping?: boolean;
  reduceMotion?: ReduceMotion;
}

export function spring(name: SpringName, overrides: SpringOverrides = {}): WithSpringConfig {
  'worklet';
  // H-016: called from UI-thread worklets (gesture onEnd, useAnimatedStyle…).
  // Without the directive the UI runtime refuses the call (worklets error).
  // SPRINGS is a plain serialisable object, so the worklet captures it by
  // value; JS behaviour is unchanged.
  const s = SPRINGS[name];
  return {
    dampingRatio: overrides.dampingRatio ?? s.dampingRatio,
    duration: overrides.duration ?? s.duration,
    velocity: overrides.velocity,
    overshootClamping: overrides.overshootClamping,
    reduceMotion: overrides.reduceMotion ?? ReduceMotion.System,
  };
}

/**
 * Spring of the session sheet (see `SESSION_SHEET_SPRING`). `velocity` is the
 * release velocity of the finger in progress units per second, so the settle
 * continues the gesture instead of restarting from rest. Reduced motion is
 * handled by the caller (a short timing instead), hence `Never` here.
 */
export function sessionSheetSpring(velocity = 0): WithSpringConfig {
  'worklet';
  return { ...SESSION_SHEET_SPRING, velocity, reduceMotion: ReduceMotion.Never };
}

/** The plain movement that replaces the sheet's spring when the system asks for reduced motion (ms). */
export const SESSION_SHEET_REDUCED_MS = 200;

/**
 * How long a discarded session takes to leave the screen (ms): from full it
 * crosses the whole screen, from the dock only the height of the bar.
 */
export function sessionSheetExitMs(fromProgress: number, reduced: boolean): number {
  'worklet';
  if (reduced) return SESSION_SHEET_REDUCED_MS;
  return fromProgress >= 0.5 ? 340 : 240;
}

/** Pressed-state scale for buttons: 0.97 at pointer-down (spec 11.7 "Réponse instantanée"). */
export const PRESS_SCALE = 0.97;

/** Easing tokens (expo-animation skill §5): never `Easing.in` on UI. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);
/** A surface that leaves for good: it gathers speed, then lands. Slow enough at the start to be seen going. */
export const EASE_EXIT = Easing.bezier(0.4, 0, 0.2, 1);

/** Duration tokens in ms: feedback / transitions / large surfaces. */
export const duration = { fast: 150, base: 250, slow: 400 } as const;

/** Hysteresis before a drag direction is committed (spec 11.7). */
export const DRAG_HYSTERESIS_PT = 10;

/** Swipe-to-delete engages beyond this offset (spec 13.3). */
export const SWIPE_DELETE_THRESHOLD_PT = 96;

/** A leftward flick faster than this (pt/s) deletes without reaching the threshold. */
export const SWIPE_DELETE_FLICK_PT_S = 800;

/** Past the threshold the row keeps following the finger, at this fraction of its travel. */
export const SWIPE_OVERSHOOT_FRICTION = 0.55;

/** A swiped-away set row starts closing its height this long after it starts leaving (ms). */
export const SET_ROW_COLLAPSE_DELAY_MS = 90;

/** Exponential decay rate used to project a fling's resting position (spec 11.7). */
export const DECELERATION_RATE = 0.998;

/**
 * Project where a fling would come to rest, given velocity (pt/s), then pick
 * the closest anchor. "The DIRECTION of the velocity decides, not the position."
 */
export function projectToAnchor(position: number, velocity: number, anchors: number[]): number {
  'worklet';
  const projected = position + (velocity / 1000) * (DECELERATION_RATE / (1 - DECELERATION_RATE));
  let best = anchors[0]!;
  let bestDist = Math.abs(projected - best);
  for (const a of anchors) {
    const d = Math.abs(projected - a);
    if (d < bestDist) {
      best = a;
      bestDist = d;
    }
  }
  return best;
}
