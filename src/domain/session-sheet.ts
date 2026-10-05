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

/** Opacity of the docked label (title and elapsed time): 1 docked, 0 from `HEADER_FADE_END` on. */
export function dockedOpacity(progress: number): number {
  'worklet';
  return 1 - clamp01(progress / HEADER_FADE_END);
}

/** Opacity of the session content and its header: the mirror of `dockedOpacity`. */
export function contentOpacity(progress: number): number {
  'worklet';
  return clamp01(progress / HEADER_FADE_END);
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

/**
 * Whether a drag that began on the list should move the sheet instead of
 * scrolling the list. Only when the sheet is full and at rest does the list
 * get a say: it keeps the touch unless it is scrolled to its top and the
 * finger moves down. A sheet that is anywhere else always follows the finger.
 */
export function listDragMovesSheet(startProgress: number, scrollY: number, translationY: number): boolean {
  'worklet';
  if (startProgress < 1) return true;
  return scrollY <= 0 && translationY > 0;
}
