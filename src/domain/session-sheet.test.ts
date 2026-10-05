import { describe, expect, test } from 'bun:test';

import {
  HEADER_FADE_END,
  SESSION_BAR_HEIGHT,
  arrivedAt,
  contentTakesTouches,
  dockedOpacity,
  dragZoneHeight,
  exitOpacity,
  hiddenProgress,
  progressFromDrag,
  releaseTarget,
  sheetHeight,
  sheetOffset,
  sheetTravel,
  TAB_BAR_GONE_AT,
  tabBarOffset,
  tabBarTakesTouches,
  velocityInProgress,
} from './session-sheet';

// iPhone 17 Pro: 874 pt high, 62 pt top inset, tab bar 50 + 34.
const phone = { screenHeight: 874, topInset: 62, tabBarHeight: 84 };

describe('geometry', () => {
  test('the sheet runs from under the status bar to the bottom of the screen', () => {
    expect(sheetHeight(phone)).toBe(812);
  });

  test('travel is the distance between docked on the tab bar and full', () => {
    const travel = sheetTravel(phone);
    expect(travel).toBe(812 - SESSION_BAR_HEIGHT - 84);
    // Docked: the top of the sheet is one bar height above the tab bar.
    const dockedTop = phone.topInset + sheetOffset(0, travel);
    expect(dockedTop).toBe(phone.screenHeight - phone.tabBarHeight - SESSION_BAR_HEIGHT);
    // Full: no offset.
    expect(sheetOffset(1, travel)).toBe(0);
  });

  test('travel never collapses to zero on a tiny window', () => {
    expect(sheetTravel({ screenHeight: 100, topInset: 60, tabBarHeight: 84 })).toBe(1);
  });

  test('the offset is linear: half way is half the travel', () => {
    expect(sheetOffset(0.5, 600)).toBe(300);
  });
});

describe('tab bar slide', () => {
  // What it takes to hide the bar: its height (84 with the home indicator) and the disc above it.
  const distance = 84 + 40;

  test('docked, the tab bar is in place', () => {
    expect(tabBarOffset(0, distance)).toBe(0);
  });

  test('it slides out as the sheet rises and is gone a third of the way up', () => {
    expect(tabBarOffset(TAB_BAR_GONE_AT / 2, distance)).toBeCloseTo(distance / 2, 6);
    expect(tabBarOffset(TAB_BAR_GONE_AT, distance)).toBeCloseTo(distance, 6);
    expect(tabBarOffset(0.5, distance)).toBe(distance);
    expect(tabBarOffset(1, distance)).toBe(distance);
  });

  test('it comes back the same way: the offset only depends on where the sheet is', () => {
    const up = [0, 0.1, 0.2, 0.3].map((p) => tabBarOffset(p, distance));
    const down = [0.3, 0.2, 0.1, 0].map((p) => tabBarOffset(p, distance)).reverse();
    expect(down).toEqual(up);
  });

  test('a sheet dragged past either end never moves the bar past its ends', () => {
    expect(tabBarOffset(-0.05, distance)).toBe(0);
    expect(tabBarOffset(1.04, distance)).toBe(distance);
  });
});

describe('tab bar touches', () => {
  test('the bar can be touched while some of it shows, not once it is gone', () => {
    expect(tabBarTakesTouches(0)).toBe(true);
    expect(tabBarTakesTouches(-0.2)).toBe(true);
    expect(tabBarTakesTouches(TAB_BAR_GONE_AT / 2)).toBe(true);
    expect(tabBarTakesTouches(TAB_BAR_GONE_AT)).toBe(false);
    expect(tabBarTakesTouches(1)).toBe(false);
  });
});

describe('header cross-fade', () => {
  test('the docked label fades out over the header, done by HEADER_FADE_END', () => {
    expect(dockedOpacity(0)).toBe(1);
    expect(dockedOpacity(HEADER_FADE_END / 2)).toBeCloseTo(0.5, 6);
    expect(dockedOpacity(HEADER_FADE_END)).toBe(0);
  });

  test('overshoot stays inside 0..1', () => {
    expect(dockedOpacity(-0.2)).toBe(1);
    expect(dockedOpacity(1.1)).toBe(0);
  });
});

describe('dragging', () => {
  test('the sheet follows the finger point for point', () => {
    // 150 pt down from full, on a 600 pt travel: a quarter of the way.
    expect(progressFromDrag(1, 150, 600)).toBeCloseTo(0.75, 6);
    // 300 pt up from docked: half way.
    expect(progressFromDrag(0, -300, 600)).toBeCloseTo(0.5, 6);
  });

  test('past either end it resists', () => {
    const above = progressFromDrag(1, -120, 600);
    expect(above).toBeGreaterThan(1);
    expect(above).toBeLessThan(1.2);
    const below = progressFromDrag(0, 120, 600);
    expect(below).toBeLessThan(0);
    expect(below).toBeGreaterThan(-0.2);
  });

  test('velocity converts with the travel, and upward is positive progress', () => {
    expect(velocityInProgress(-600, 600)).toBe(1);
    expect(velocityInProgress(300, 600)).toBe(-0.5);
  });
});

describe('release', () => {
  const travel = 600;

  test('a slow release settles on the nearer end', () => {
    expect(releaseTarget(0.6, 0, travel)).toBe(1);
    expect(releaseTarget(0.4, 0, travel)).toBe(0);
    expect(releaseTarget(0.5, 0, travel)).toBe(1);
  });

  test('a flick down from near the top docks the sheet', () => {
    expect(releaseTarget(0.9, 1200, travel)).toBe(0);
  });

  test('a flick up from the bar opens it', () => {
    expect(releaseTarget(0.08, -1200, travel)).toBe(1);
  });

  test('a small flick does not beat the position', () => {
    expect(releaseTarget(0.9, 300, travel)).toBe(1);
    expect(releaseTarget(0.1, -300, travel)).toBe(0);
  });

  test('reversing the finger before letting go reverses the outcome', () => {
    // Dragged most of the way down, then flicked back up.
    expect(releaseTarget(0.3, -900, travel)).toBe(1);
  });
});

describe('drag zone', () => {
  test('the sheet is dragged by its header, whatever its height', () => {
    expect(dragZoneHeight(76)).toBe(76);
    expect(dragZoneHeight(120)).toBe(120);
  });

  test('before the header is measured, the zone is the docked bar', () => {
    expect(dragZoneHeight(0)).toBe(SESSION_BAR_HEIGHT);
  });
});

describe('arrival', () => {
  test('the sheet has arrived only close to an end', () => {
    expect(arrivedAt(1)).toBe(1);
    expect(arrivedAt(0.997)).toBe(1);
    expect(arrivedAt(0)).toBe(0);
    expect(arrivedAt(0.003)).toBe(0);
    expect(arrivedAt(0.5)).toBeNull();
    expect(arrivedAt(0.98)).toBeNull();
    expect(arrivedAt(0.02)).toBeNull();
  });

  test('past an end, or below the dock, it is at that end', () => {
    expect(arrivedAt(1.04)).toBe(1);
    expect(arrivedAt(-0.2)).toBe(0);
  });

  test('touches change hands half way', () => {
    expect(contentTakesTouches(0.49)).toBe(false);
    expect(contentTakesTouches(0.5)).toBe(true);
    expect(contentTakesTouches(1)).toBe(true);
    expect(contentTakesTouches(-0.2)).toBe(false);
  });
});

describe('entering and leaving', () => {
  test('hidden, the top edge of the sheet is at the bottom of the window', () => {
    const travel = sheetTravel(phone);
    const hidden = hiddenProgress(phone);
    expect(hidden).toBeLessThan(0);
    expect(phone.topInset + sheetOffset(hidden, travel)).toBeCloseTo(phone.screenHeight, 6);
    // The tab bar is in place and the docked label is the one showing.
    expect(tabBarOffset(hidden, 124)).toBe(0);
    expect(dockedOpacity(hidden)).toBe(1);
  });

  test('a sheet that leaves fades from where it was to nothing at the bottom', () => {
    const hidden = hiddenProgress(phone);
    expect(exitOpacity(1, 1, hidden)).toBe(1);
    expect(exitOpacity((1 + hidden) / 2, 1, hidden)).toBeCloseTo(0.5, 6);
    expect(exitOpacity(hidden, 1, hidden)).toBe(0);
    // From the dock, the same rule over a shorter way.
    expect(exitOpacity(0, 0, hidden)).toBe(1);
    expect(exitOpacity(hidden / 2, 0, hidden)).toBeCloseTo(0.5, 6);
  });

  test('it never leaves the 0..1 range, and a sheet already hidden is transparent', () => {
    const hidden = hiddenProgress(phone);
    expect(exitOpacity(1.05, 1, hidden)).toBe(1);
    expect(exitOpacity(hidden - 0.1, 1, hidden)).toBe(0);
    expect(exitOpacity(hidden, hidden, hidden)).toBe(0);
  });
});
