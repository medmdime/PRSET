import { describe, expect, test } from 'bun:test';

import { nextWeeklyFireDates } from './notifications-weekly';

describe('nextWeeklyFireDates', () => {
  test('single day forward', () => {
    const now = new Date('2026-09-02T10:00:00').getTime();
    const dates = nextWeeklyFireDates([4], 9, 0, now);
    expect(dates.length).toBe(1);
    expect(dates[0]!.getDay()).toBe(4);
    expect(dates[0]!.getHours()).toBe(9);
    expect(dates[0]!.getTime() > now).toBe(true);
  });

  test('today already passed goes next week', () => {
    const now = new Date('2026-09-02T10:00:00').getTime();
    const dates = nextWeeklyFireDates([3], 9, 0, now);
    expect(dates[0]!.getDate()).toBe(9);
    expect(dates[0]!.getDay()).toBe(3);
  });

  test('multiple days sorted', () => {
    const now = new Date('2026-09-02T10:00:00').getTime();
    const dates = nextWeeklyFireDates([1, 5], 18, 30, now);
    expect(dates.length).toBe(2);
    expect(dates[0]!.getTime() < dates[1]!.getTime()).toBe(true);
  });

  test('Sunday 7 maps to 0', () => {
    const now = new Date('2026-09-06T10:00:00').getTime();
    const dates = nextWeeklyFireDates([7], 10, 0, now);
    expect(dates[0]!.getDay()).toBe(0);
  });

  test('same day later today stays today', () => {
    const now = new Date('2026-09-02T08:00:00').getTime();
    const dates = nextWeeklyFireDates([3], 9, 0, now);
    expect(dates[0]!.getDate()).toBe(2);
    expect(dates[0]!.getHours()).toBe(9);
  });
});
