import { describe, expect, test } from 'bun:test';

import { bucketByWeek } from '@/domain/streak';

import { dedupeLabels, lineYDomain, movingAverage, toWeekBars } from './adapters';

const NOW = new Date(2026, 7, 10, 12, 0).getTime(); // Mon 2026-08-10

describe('toWeekBars', () => {
  test('buckets workouts by week, keeping empty weeks, oldest first', () => {
    const workouts = [
      { id: 'a', startedAt: new Date(2026, 6, 27, 18).getTime() },
      { id: 'b', startedAt: new Date(2026, 6, 28, 9).getTime() },
      { id: 'c', startedAt: new Date(2026, 7, 3, 20).getTime() },
    ];
    const bars = toWeekBars(bucketByWeek(workouts, (w) => w.startedAt, 3, NOW));
    expect(bars).toHaveLength(3);
    expect(bars.map((b) => b.v)).toEqual([2, 1, 0]);
    expect(bars[0]?.key).toBe('2026-07-27');
    expect(bars[0]?.label).toBe('27/07');
  });

  test('0 workouts → one zero bar per week', () => {
    const bars = toWeekBars(bucketByWeek([], () => 0, 4, NOW));
    expect(bars).toHaveLength(4);
    expect(bars.every((b) => b.v === 0)).toBe(true);
  });
});

describe('dedupeLabels', () => {
  test('keeps the first of a run, blanks the repeats (août août sept.)', () => {
    const labels = dedupeLabels(['août', 'août', 'août', 'sept.', 'sept.'], (v) => v);
    expect(labels).toEqual(['août', '', '', 'sept.', '']);
  });

  test('distinct labels pass through unchanged', () => {
    expect(dedupeLabels(['juil.', 'août', 'sept.'], (v) => v)).toEqual(['juil.', 'août', 'sept.']);
  });
});

describe('movingAverage', () => {
  test('0 and 1 point pass through', () => {
    expect(movingAverage([])).toEqual([]);
    expect(movingAverage([{ t: 1, v: 42 }], 7)).toEqual([{ t: 1, v: 42 }]);
  });

  test('centred 7-window with clamped edges', () => {
    const pts = [1, 2, 3, 4, 5, 6, 7, 8].map((v, i) => ({ t: i, v }));
    const ma = movingAverage(pts, 7);
    expect(ma[0]?.v).toBe(2.5); // 1..4
    expect(ma[3]?.v).toBe(4); // 1..7
    expect(ma[4]?.v).toBe(5); // 2..8
    expect(ma[7]?.v).toBe(6.5); // 5..8
  });
});

describe('lineYDomain (G-069)', () => {
  test('empty series falls back to [0, 1]', () => {
    expect(lineYDomain([])).toEqual([0, 1]);
  });

  test('scales to [min − pad, max + pad] with 5 % padding (weight curve off zero)', () => {
    // Range 76..80 → pad = max(4 × 0.05, 1) = 1.
    expect(lineYDomain([78.4, 78.7, 76, 80])).toEqual([75, 81]);
  });

  test('pad is 5 % of the range when it exceeds one unit', () => {
    // Range 0..100 → pad = 5.
    expect(lineYDomain([0, 100])).toEqual([-5, 105]);
  });

  test('flat series still gets a visible band (at least one unit each side)', () => {
    expect(lineYDomain([80, 80])).toEqual([79, 81]);
  });

  test('goal line outside the series extends the domain', () => {
    const [lo, hi] = lineYDomain([78.4, 79.1], 76);
    expect(lo).toBe(75);
    expect(hi).toBeCloseTo(80.1, 10);
    // Goal inside the series changes nothing.
    expect(lineYDomain([76, 80], 78)).toEqual([75, 81]);
  });
});