import { describe, expect, test } from 'bun:test';

import {
  HEADER_FADE_END,
  SESSION_BAR_HEIGHT,
  contentOpacity,
  dockedOpacity,
  listDragMovesSheet,
  progressFromDrag,
  releaseTarget,
  sheetHeight,
  sheetOffset,
  sheetTravel,
  tabBarCover,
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

describe('tab bar cover', () => {
  const travel = sheetTravel(phone);

  test('docked, the tab bar is fully visible', () => {
    expect(tabBarCover(0, travel, 84)).toBe(0);
  });

  test('the sheet covers the bar point for point as it rises, then stays over it', () => {
    expect(tabBarCover(42 / travel, travel, 84)).toBeCloseTo(42, 6);
    expect(tabBarCover(84 / travel, travel, 84)).toBeCloseTo(84, 6);
    expect(tabBarCover(0.5, travel, 84)).toBe(84);
    expect(tabBarCover(1, travel, 84)).toBe(84);
  });

  test('an overshoot below docked never uncovers more than the bar', () => {
    expect(tabBarCover(-0.05, travel, 84)).toBe(0);
  });
});

describe('header cross-fade', () => {
  test('docked label and content are mirrors, done by HEADER_FADE_END', () => {
    expect(dockedOpacity(0)).toBe(1);
    expect(contentOpacity(0)).toBe(0);
    expect(dockedOpacity(HEADER_FADE_END / 2)).toBeCloseTo(0.5, 6);
    expect(contentOpacity(HEADER_FADE_END / 2)).toBeCloseTo(0.5, 6);
    expect(dockedOpacity(HEADER_FADE_END)).toBe(0);
    expect(contentOpacity(HEADER_FADE_END)).toBe(1);
    expect(contentOpacity(1)).toBe(1);
  });

  test('overshoot stays inside 0..1', () => {
    expect(dockedOpacity(-0.2)).toBe(1);
    expect(contentOpacity(1.1)).toBe(1);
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

describe('list or sheet', () => {
  test('a full sheet lets its list scroll', () => {
    expect(listDragMovesSheet(1, 240, 30)).toBe(false);
    expect(listDragMovesSheet(1, 0, -30)).toBe(false);
  });

  test('at the top of the list, a downward drag moves the sheet', () => {
    expect(listDragMovesSheet(1, 0, 12)).toBe(true);
  });

  test('a sheet that is not full always follows the finger', () => {
    expect(listDragMovesSheet(0.4, 500, -20)).toBe(true);
    expect(listDragMovesSheet(0, 0, -20)).toBe(true);
  });
});
