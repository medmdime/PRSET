import { describe, expect, test } from 'bun:test';

import { calendarDotSize, intensityOf } from './calendar';

describe('intensityOf', () => {
  const q = [100, 200, 300, 400];
  test('zero or negative volume is step 0', () => {
    expect(intensityOf(0, q)).toBe(0);
    expect(intensityOf(-5, q)).toBe(0);
  });
  test('maps quintiles to steps 0–4', () => {
    expect(intensityOf(50, q)).toBe(0);
    expect(intensityOf(100, q)).toBe(1);
    expect(intensityOf(200, q)).toBe(2);
    expect(intensityOf(300, q)).toBe(3);
    expect(intensityOf(400, q)).toBe(4);
    expect(intensityOf(9999, q)).toBe(4);
  });
});

describe('calendarDotSize', () => {
  test('spans 6–12 pt over 5 steps', () => {
    expect(calendarDotSize(0)).toBe(6);
    expect(calendarDotSize(4)).toBe(12);
    expect(calendarDotSize(2)).toBe(9);
  });
});
