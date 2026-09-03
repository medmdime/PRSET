import { describe, expect, test } from 'bun:test';

import { BAR_MAX_KG, BAR_MIN_KG, clampRest, formatRest, isValidBar, isValidIncrement, REST_MAX_S, REST_MIN_S } from './settings-ranges';

describe('clampRest', () => {
  test('accepts the bounds 30 and 300', () => {
    expect(clampRest(REST_MIN_S)).toBe(30);
    expect(clampRest(REST_MAX_S)).toBe(300);
  });

  test('clamps outside 30–300', () => {
    expect(clampRest(0)).toBe(30);
    expect(clampRest(29)).toBe(30);
    expect(clampRest(301)).toBe(300);
    expect(clampRest(9999)).toBe(300);
  });

  test('snaps to 15 s steps', () => {
    expect(clampRest(37)).toBe(30);
    expect(clampRest(38)).toBe(45);
    expect(clampRest(120)).toBe(120);
    expect(clampRest(127)).toBe(120);
    expect(clampRest(133)).toBe(135);
  });

  test('rejects non-finite values', () => {
    expect(clampRest(Number.NaN)).toBe(30);
    expect(clampRest(Number.POSITIVE_INFINITY)).toBe(30);
  });
});

describe('isValidIncrement', () => {
  test('only 1 / 1.25 / 2.5 / 5 pass', () => {
    expect(isValidIncrement(1)).toBe(true);
    expect(isValidIncrement(1.25)).toBe(true);
    expect(isValidIncrement(2.5)).toBe(true);
    expect(isValidIncrement(5)).toBe(true);
    expect(isValidIncrement(0.5)).toBe(false);
    expect(isValidIncrement(2)).toBe(false);
    expect(isValidIncrement(10)).toBe(false);
  });
});

describe('isValidBar', () => {
  test('bar "Autre" accepts 5–50', () => {
    expect(isValidBar(BAR_MIN_KG)).toBe(true);
    expect(isValidBar(BAR_MAX_KG)).toBe(true);
    expect(isValidBar(20)).toBe(true);
    expect(isValidBar(4.9)).toBe(false);
    expect(isValidBar(50.1)).toBe(false);
    expect(isValidBar(Number.NaN)).toBe(false);
  });
});

describe('formatRest', () => {
  test('renders m:ss', () => {
    expect(formatRest(30)).toBe('0:30');
    expect(formatRest(120)).toBe('2:00');
    expect(formatRest(300)).toBe('5:00');
  });
});
