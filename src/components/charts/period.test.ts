import { describe, expect, test } from 'bun:test';

import { weekStartOf } from '@/domain/streak';

import { periodStart, xTicks } from './period';

const NOW = new Date(2026, 7, 10, 15, 30).getTime(); // Mon 2026-08-10 15:30 local

describe('periodStart', () => {
  test("'all' returns null", () => {
    expect(periodStart('all', NOW)).toBeNull();
  });

  test("'8S' starts 8 weeks before the current week start", () => {
    const expected = weekStartOf(NOW).getTime() - 8 * 7 * 86_400_000;
    expect(periodStart('8S', NOW)).toBe(expected);
  });

  test("'3M' / '6M' / '1A' count calendar months back", () => {
    expect(periodStart('3M', NOW)).toBe(new Date(2026, 4, 10, 15, 30).getTime());
    expect(periodStart('6M', NOW)).toBe(new Date(2026, 1, 10, 15, 30).getTime());
    expect(periodStart('1A', NOW)).toBe(new Date(2025, 7, 10, 15, 30).getTime());
  });
});

describe('xTicks', () => {
  test('fewer points than max returns every index', () => {
    expect(xTicks([{ t: 1 }, { t: 2 }, { t: 3 }])).toEqual([0, 1, 2]);
  });

  test('spreads start / middle / end when more points', () => {
    const pts = Array.from({ length: 7 }, (_, i) => ({ t: i }));
    expect(xTicks(pts)).toEqual([0, 3, 6]);
  });

  test('never exceeds max', () => {
    const pts = Array.from({ length: 100 }, (_, i) => ({ t: i }));
    expect(xTicks(pts, 3)).toHaveLength(3);
    expect(xTicks(pts, 2)).toHaveLength(2);
  });
});