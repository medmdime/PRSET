// The session sheet: geometry and motion rules, as pure functions.
//
// The sheet is one view. `progress` says where it is: 0 = docked (only its
// top bar shows, sitting on the tab bar; the rest is behind the tab bar and
// below the screen), 1 = full (its top edge under the status bar). Between the two it only translates vertically, 1:1 with the
// finger — no scaling, no second card fading in. Measured reference:
// docs/MOTION.md §1–2.
//
// Everything here runs on the UI thread during a gesture, hence 'worklet'.

/** Height of the docked bar (the top of the sheet), in points. */
export const SESSION_BAR_HEIGHT = 64;

/** The header content has finished cross-fading once the sheet is this far open. */
export const HEADER_FADE_END = 0.35;

/** The tab bar has left the screen once the sheet is this far open (measured: about a third). */
export const TAB_BAR_GONE_AT = 1 / 3;

/** Resistance of the sheet when dragged past either end (0 = stuck, 1 = free). */
const RUBBER_BAND = 0.25;

/**
 * How far ahead of the finger the release looks, in seconds: the sheet goes
 * where the fling would have carried it, so direction and speed decide, not
 * which half of the screen the finger was in.
 */
const PROJECTION_TIME_S = 0.3;

export interface SessionSheetGeometry {
  /** Window height. */
  screenHeight: number;
  /** Safe-area top: the full sheet starts right under it. */
  topInset: number;
  /** Height of the tab bar including the bottom safe area: the docked bar sits on it. */
  tabBarHeight: number;
}

const clamp01 = (v: number): number => {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

/** Height of the sheet: from under the status bar to the bottom of the screen. */
export function sheetHeight(g: SessionSheetGeometry): number {
  'worklet';
  return g.screenHeight - g.topInset;
}

/** Distance, in points, between the docked position and the full position. */
export function sheetTravel(g: SessionSheetGeometry): number {
  'worklet';
  return Math.max(1, sheetHeight(g) - SESSION_BAR_HEIGHT - g.tabBarHeight);
}

/** Vertical offset of the sheet from its full position: `travel` when docked, 0 when full. */
export function sheetOffset(progress: number, travel: number): number {
  'worklet';
  return (1 - progress) * travel;
}

/**
 * How far the tab bar has slid down, out of the screen. It leaves as the sheet
 * rises and is gone once the sheet has done `TAB_BAR_GONE_AT` of its way; it
 * comes back the same way when the sheet docks (docs/MOTION.md §2).
 * `distance` is what it takes to hide the bar entirely: its height and
 * whatever stands above its top edge.
 */
export function tabBarOffset(progress: number, distance: number): number {
  'worklet';
  return distance * clamp01(progress / TAB_BAR_GONE_AT);
}

/** Whether the tab bar can be touched: as long as some of it is on screen. */
export function tabBarTakesTouches(progress: number): boolean {
  'worklet';
  return progress < TAB_BAR_GONE_AT;
}

/**
 * Opacity of the docked bar (title and elapsed time), which lies over the
 * session header: 1 docked, 0 from `HEADER_FADE_END` on. It is opaque, so as
 * it fades the header under it shows through — a cross-fade with no dip, and
 * the session content itself never has to be faded.
 */
export function dockedOpacity(progress: number): number {
  'worklet';
  return 1 - clamp01(progress / HEADER_FADE_END);
}

/**
 * Where the sheet is when it is not on screen at all: below the docked
 * position by the docked bar and the tab bar, so its top edge is at the
 * bottom of the window. A workout that starts rises from there; a workout
 * that is discarded sinks to there. Negative: `progress` 0 is docked.
 */
export function hiddenProgress(g: SessionSheetGeometry): number {
  'worklet';
  return -(SESSION_BAR_HEIGHT + g.tabBarHeight) / sheetTravel(g);
}

/**
 * Opacity of the whole sheet while it leaves (a discarded workout): it fades
 * as it sinks, from 1 where the exit began (`from`) to 0 at `hidden`.
 */
export function exitOpacity(progress: number, from: number, hidden: number): number {
  'worklet';
  if (from <= hidden) return 0;
  return clamp01((progress - hidden) / (from - hidden));
}

/** How close to an end the sheet has to be to count as arrived there. */
const ARRIVED_WITHIN = 0.005;

/**
 * Which end the sheet has arrived at: 1 = full, 0 = docked (or below), and
 * `null` while it is on its way. What React has to know about the sheet
 * (what is hidden from assistive technologies, the keyboard to put away)
 * changes on arrival only, so that nothing re-renders in the middle of the
 * movement. Who receives touches is decided separately, half way
 * (`takesTouches`), on the UI thread.
 */
export function arrivedAt(progress: number): 0 | 1 | null {
  'worklet';
  if (progress >= 1 - ARRIVED_WITHIN) return 1;
  if (progress <= ARRIVED_WITHIN) return 0;
  return null;
}

/** Whether the session content receives touches (true) or the docked bar does (false). */
export function contentTakesTouches(progress: number): boolean {
  'worklet';
  return progress >= 0.5;
}

/**
 * Height of the zone, from the top edge of the sheet, where a drag moves the
 * sheet: the grabber and the session header, and never less than the docked
 * bar. A drag that starts anywhere below belongs to the list.
 */
export function dragZoneHeight(headerHeight: number): number {
  'worklet';
  return Math.max(SESSION_BAR_HEIGHT, headerHeight);
}

/**
 * Progress while the finger drags: the sheet follows it point for point
 * (`translationY` is positive downwards). Past either end it resists.
 */
export function progressFromDrag(startProgress: number, translationY: number, travel: number): number {
  'worklet';
  const raw = startProgress - translationY / travel;
  if (raw > 1) return 1 + (raw - 1) * RUBBER_BAND;
  if (raw < 0) return raw * RUBBER_BAND;
  return raw;
}

/** Finger velocity (points per second, positive downwards) in progress units per second. */
export function velocityInProgress(velocityY: number, travel: number): number {
  'worklet';
  return -velocityY / travel;
}

/**
 * Where the sheet goes when the finger lets go: docked (0) or full (1). The
 * position is projected ahead by the release velocity, so a flick down from
 * near the top docks and a flick up from the bar opens; a slow release
 * settles on the nearer end.
 */
export function releaseTarget(progress: number, velocityY: number, travel: number): 0 | 1 {
  'worklet';
  const projected = progress + velocityInProgress(velocityY, travel) * PROJECTION_TIME_S;
  return projected >= 0.5 ? 1 : 0;
}
