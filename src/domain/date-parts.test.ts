import { describe, expect, test } from 'bun:test';

import { clampMoment, withDayOf, withTimeOf } from './date-parts';

// Local-time constructors on purpose: the functions work in the device's time zone.
const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s).getTime();

describe('withDayOf', () => {
  test('changes the day and keeps the time of day', () => {
    const current = at(2026, 10, 5, 18, 30, 12);
    expect(withDayOf(current, at(2026, 10, 3))).toBe(at(2026, 10, 3, 18, 30, 12));
  });
  test('the time of day of the picked day is ignored', () => {
    const current = at(2026, 10, 5, 18, 30);
    expect(withDayOf(current, at(2026, 9, 28, 7, 45))).toBe(at(2026, 9, 28, 18, 30));
  });
  test('across a month and a year', () => {
    expect(withDayOf(at(2026, 1, 31, 23, 59), at(2025, 12, 1))).toBe(at(2025, 12, 1, 23, 59));
  });
});

describe('withTimeOf', () => {
  test('changes hour and minute and keeps the day', () => {
    const current = at(2026, 10, 5, 18, 30);
    expect(withTimeOf(current, at(2026, 10, 9, 7, 5))).toBe(at(2026, 10, 5, 7, 5));
  });
  test('lands on the minute', () => {
    expect(withTimeOf(at(2026, 10, 5, 18, 30, 44), at(2026, 10, 5, 19, 0, 59))).toBe(at(2026, 10, 5, 19, 0, 0));
  });
});

describe('clampMoment', () => {
  const min = at(2026, 10, 4, 12);
  const max = at(2026, 10, 5, 12);
  test('inside the bounds: unchanged', () => {
    expect(clampMoment(at(2026, 10, 5, 8), min, max)).toBe(at(2026, 10, 5, 8));
  });
  test('past either bound: the bound', () => {
    expect(clampMoment(at(2026, 10, 6), min, max)).toBe(max);
    expect(clampMoment(at(2026, 10, 1), min, max)).toBe(min);
  });
  test('a missing bound does not constrain', () => {
    expect(clampMoment(at(2030, 1, 1), min)).toBe(at(2030, 1, 1));
    expect(clampMoment(at(2000, 1, 1), undefined, max)).toBe(at(2000, 1, 1));
  });
  test('picking today with a time later than now is brought back to now', () => {
    const now = at(2026, 10, 5, 12);
    const typed = withDayOf(at(2026, 10, 4, 18, 30), at(2026, 10, 5));
    expect(clampMoment(typed, undefined, now)).toBe(now);
  });
});
