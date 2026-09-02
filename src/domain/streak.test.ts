import { describe, expect, test } from 'bun:test';

import { bucketByWeek, computeStreak, currentWeekProgress, weekKey, weekStartOf } from './streak';

// Wednesday 2026-09-02 12:00 local
const NOW = new Date(2026, 8, 2, 12).getTime();
const day = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).getTime();

describe('weeks', () => {
  test('monday start (default)', () => {
    expect(weekKey(NOW)).toBe('2026-08-31');
    expect(weekStartOf(day(2026, 8, 30)).getDate()).toBe(24); // Sunday belongs to the week of Mon 24
  });
  test('sunday and saturday starts', () => {
    expect(weekKey(NOW, 'sunday')).toBe('2026-08-30');
    expect(weekKey(NOW, 'saturday')).toBe('2026-08-29');
  });
});

describe('bucketByWeek', () => {
  test('includes empty weeks, oldest first', () => {
    const items = [day(2026, 9, 1), day(2026, 8, 25), day(2026, 8, 10)];
    const b = bucketByWeek(items, (t) => t, 4, NOW);
    expect(b.map((x) => x.key)).toEqual(['2026-08-10', '2026-08-17', '2026-08-24', '2026-08-31']);
    expect(b.map((x) => x.items.length)).toEqual([1, 0, 1, 1]);
  });
});

describe('streak (spec 06.6)', () => {
  test('counts consecutive completed weeks ≥ goal; current week only if already met', () => {
    const times = [
      // week of 2026-08-17: 2 workouts
      day(2026, 8, 18),
      day(2026, 8, 20),
      // week of 2026-08-24: 2 workouts
      day(2026, 8, 25),
      day(2026, 8, 27),
      // current week: 1 workout so far
      day(2026, 9, 1),
    ];
    expect(computeStreak(times, 2, NOW)).toBe(2);
    expect(computeStreak([...times, day(2026, 9, 2, 8)], 2, NOW)).toBe(3);
    expect(computeStreak(times, 3, NOW)).toBe(0);
  });
  test('a missed week breaks the streak', () => {
    const times = [day(2026, 8, 11), day(2026, 8, 25)];
    expect(computeStreak(times, 1, NOW)).toBe(1);
  });
  test('progress of the current week', () => {
    expect(currentWeekProgress([day(2026, 9, 1), day(2026, 8, 20)], 4, NOW)).toEqual({ done: 1, goal: 4, remaining: 3 });
  });
});
