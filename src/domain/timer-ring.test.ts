import { describe, expect, test } from 'bun:test';

import { adjustRest, platesRemaining, remainingFraction, remainingSeconds } from './timer-ring';

describe('platesRemaining', () => {
  test('5 at start', () => {
    expect(platesRemaining(0, 120)).toBe(5);
  });
  test('loses one each fifth', () => {
    expect(platesRemaining(0, 100)).toBe(5);
    expect(platesRemaining(20, 100)).toBe(4);
    expect(platesRemaining(40, 100)).toBe(3);
    expect(platesRemaining(60, 100)).toBe(2);
    expect(platesRemaining(80, 100)).toBe(1);
    expect(platesRemaining(100, 100)).toBe(0);
  });
  test('clamps', () => {
    expect(platesRemaining(-10, 100)).toBe(5);
    expect(platesRemaining(200, 100)).toBe(0);
    expect(platesRemaining(0, 0)).toBe(0);
  });
  test('ring example 2:00', () => {
    expect(platesRemaining(0, 120)).toBe(5);
    expect(platesRemaining(24, 120)).toBe(4);
    expect(platesRemaining(48, 120)).toBe(3);
    expect(platesRemaining(72, 120)).toBe(2);
    expect(platesRemaining(96, 120)).toBe(1);
  });
});

describe('remaining time, from the end of the rest', () => {
  const T0 = 1_000_000;
  test('the label rounds up and stops at zero', () => {
    expect(remainingSeconds(T0 + 60_000, T0)).toBe(60);
    expect(remainingSeconds(T0 + 60_000, T0 + 1)).toBe(60);
    expect(remainingSeconds(T0 + 60_000, T0 + 1_000)).toBe(59);
    expect(remainingSeconds(T0 + 60_000, T0 + 90_000)).toBe(0);
  });
  test('the ring fraction follows the clock, also after a gap in the background', () => {
    expect(remainingFraction(T0 + 120_000, 120, T0)).toBe(1);
    expect(remainingFraction(T0 + 120_000, 120, T0 + 30_000)).toBe(0.75);
    // 70 s passed while the app was away: the fraction is read from the end time, not counted.
    expect(remainingFraction(T0 + 120_000, 120, T0 + 100_000)).toBeCloseTo(1 / 6, 10);
    expect(remainingFraction(T0 + 120_000, 120, T0 + 500_000)).toBe(0);
    expect(remainingFraction(T0, 0, T0)).toBe(0);
  });
});

describe('adjustRest', () => {
  const T0 = 1_000_000;
  const clock = { endsAt: T0 + 60_000, totalS: 60 };

  test('+15 s after 20 s: the end moves, the elapsed part stays', () => {
    const now = T0 + 20_000;
    const next = adjustRest(clock, 15, now);
    expect(next).toEqual({ endsAt: T0 + 75_000, totalS: 75 });
    // 55 s left of 75: the ring goes from 40/60 to 55/75, it does not restart.
    expect(remainingFraction(next.endsAt, next.totalS, now)).toBeCloseTo(55 / 75, 10);
  });

  test('−15 s shortens the total with the time left', () => {
    const now = T0 + 20_000;
    const next = adjustRest(clock, -15, now);
    expect(next).toEqual({ endsAt: T0 + 45_000, totalS: 45 });
    expect(remainingFraction(next.endsAt, next.totalS, now)).toBeCloseTo(25 / 45, 10);
  });

  test('−15 s stops at 15 s left', () => {
    const now = T0 + 40_000;
    expect(adjustRest(clock, -15, now)).toEqual({ endsAt: now + 15_000, totalS: 55 });
  });

  test('−15 s with less than 15 s left changes nothing (it never lengthens)', () => {
    const now = T0 + 52_000;
    expect(adjustRest(clock, -15, now)).toBe(clock);
  });

  test('+15 s stops at 10 minutes left', () => {
    const long = { endsAt: T0 + 595_000, totalS: 600 };
    expect(adjustRest(long, 15, T0)).toEqual({ endsAt: T0 + 600_000, totalS: 600 });
    expect(adjustRest({ endsAt: T0 + 600_000, totalS: 600 }, 15, T0)).toEqual({ endsAt: T0 + 600_000, totalS: 600 });
  });

  test('after a gap in the background the adjustment starts from the real time left', () => {
    const now = T0 + 50_000;
    const next = adjustRest(clock, 15, now);
    expect(next).toEqual({ endsAt: T0 + 75_000, totalS: 75 });
    expect(remainingFraction(next.endsAt, next.totalS, now)).toBeCloseTo(25 / 75, 10);
  });
});
