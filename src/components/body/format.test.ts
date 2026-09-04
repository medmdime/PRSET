import { describe, expect, test } from 'bun:test';

import { KG_PER_LB, CM_PER_INCH } from '@/domain/calc';

import { delta30, displayValue, isGoalReached, isMovingTowardGoal, isTowardGoal, parseInput, trend } from './format';

const kg = { weightUnit: 'kg' as const, lengthUnit: 'cm' as const };
const imperial = { weightUnit: 'lb' as const, lengthUnit: 'in' as const };

describe('displayValue', () => {
  test('weight in kg', () => {
    expect(displayValue('weight', 78.4, kg)).toEqual({ value: 78.4, unit: 'kg', text: '78,4 kg' });
  });
  test('weight in lb converts from kg', () => {
    const d = displayValue('weight', 78.4, imperial);
    expect(d.unit).toBe('lb');
    expect(d.value).toBeCloseTo(78.4 / KG_PER_LB, 6);
    expect(d.text).toContain('lb');
  });
  test('bodyfat shows % with no conversion', () => {
    expect(displayValue('bodyfat', 15.2, kg)).toEqual({ value: 15.2, unit: '%', text: '15,2 %' });
    expect(displayValue('bodyfat', 15.2, imperial)).toEqual({ value: 15.2, unit: '%', text: '15,2 %' });
  });
  test('lengths follow lengthUnit', () => {
    expect(displayValue('waist', 82, kg)).toEqual({ value: 82, unit: 'cm', text: '82 cm' });
    const d = displayValue('waist', 82, imperial);
    expect(d.unit).toBe('in');
    expect(d.value).toBeCloseTo(82 / CM_PER_INCH, 6);
    expect(d.text).toContain('in');
  });
  test('english locale uses a dot', () => {
    expect(displayValue('weight', 78.4, kg, 'en').text).toBe('78.4 kg');
  });
});

describe('parseInput', () => {
  test('french comma accepted, stored canonical', () => {
    expect(parseInput('weight', '78,4', kg)).toBeCloseTo(78.4, 6);
  });
  test('lb value converts to kg', () => {
    // 78.4 lb → kg
    expect(parseInput('weight', '78,4', imperial)).toBeCloseTo(78.4 * KG_PER_LB, 6);
  });
  test('lengths convert in → cm', () => {
    expect(parseInput('waist', '32', imperial)).toBeCloseTo(32 * CM_PER_INCH, 6);
    expect(parseInput('waist', '82', kg)).toBeCloseTo(82, 6);
  });
  test('bodyfat has no conversion and caps at 70', () => {
    expect(parseInput('bodyfat', '15,2', imperial)).toBeCloseTo(15.2, 6);
    expect(parseInput('bodyfat', '80', kg)).toBeNull();
  });
  test('invalid inputs return null', () => {
    expect(parseInput('weight', '', kg)).toBeNull();
    expect(parseInput('weight', 'abc', kg)).toBeNull();
    expect(parseInput('weight', '-5', kg)).toBeNull();
    expect(parseInput('weight', '0', kg)).toBeNull();
  });
});

describe('trend', () => {
  test('up / down / flat with the 0.1 threshold', () => {
    expect(trend([{ value: 78 }, { value: 79 }])).toBe('up');
    expect(trend([{ value: 79 }, { value: 78 }])).toBe('down');
    expect(trend([{ value: 78 }, { value: 78.05 }])).toBe('flat');
    expect(trend([{ value: 78 }])).toBe('flat');
    expect(trend([])).toBe('flat');
  });
});

describe('isMovingTowardGoal', () => {
  test('down toward a lower goal', () => {
    expect(isMovingTowardGoal(78.4, -0.8, 76)).toBe(true);
  });
  test('up toward a higher goal', () => {
    expect(isMovingTowardGoal(70, 0.5, 72)).toBe(true);
  });
  test('away from the goal', () => {
    expect(isMovingTowardGoal(78.4, 0.8, 76)).toBe(false);
    expect(isMovingTowardGoal(70, -0.5, 72)).toBe(false);
  });
  test('null delta, null goal, flat delta or reached goal', () => {
    expect(isMovingTowardGoal(78.4, null, 76)).toBe(false);
    expect(isMovingTowardGoal(78.4, -0.8, null)).toBe(false);
    expect(isMovingTowardGoal(78.4, 0, 76)).toBe(false);
    expect(isMovingTowardGoal(76, -0.8, 76)).toBe(false);
  });
});

describe('delta30', () => {
  test('last minus first inside the window', () => {
    const now = new Date('2026-09-03T12:00:00').getTime();
    const day = 86_400_000;
    const list = [
      { value: 80, measuredAt: now - 40 * day }, // outside
      { value: 79, measuredAt: now - 10 * day },
      { value: 78.2, measuredAt: now - 1 * day },
    ];
    expect(delta30(list, now)).toBeCloseTo(-0.8, 6);
  });
  test('null with fewer than 2 points in 30 days', () => {
    const now = Date.now();
    expect(delta30([{ value: 78, measuredAt: now }], now)).toBeNull();
    expect(delta30([], now)).toBeNull();
  });
});

describe('isGoalReached', () => {
  test('losing: at or past the goal counts, above does not', () => {
    expect(isGoalReached(80, 76, 76)).toBe(true);
    expect(isGoalReached(80, 75.2, 76)).toBe(true);
    expect(isGoalReached(80, 76.05, 76)).toBe(true);
    expect(isGoalReached(80, 77, 76)).toBe(false);
  });
  test('gaining: at or past the goal counts, below does not', () => {
    expect(isGoalReached(70, 76, 76)).toBe(true);
    expect(isGoalReached(70, 76.8, 76)).toBe(true);
    expect(isGoalReached(70, 75.95, 76)).toBe(true);
    expect(isGoalReached(70, 75, 76)).toBe(false);
  });
  test('null inputs never reached', () => {
    expect(isGoalReached(null, 76, 76)).toBe(false);
    expect(isGoalReached(80, null, 76)).toBe(false);
    expect(isGoalReached(80, 76, null)).toBe(false);
  });
});

describe('isTowardGoal', () => {
  test('step shrinking the gap counts', () => {
    expect(isTowardGoal(80, 79, 76)).toBe(true);
    expect(isTowardGoal(80, 80.5, 76)).toBe(false);
    expect(isTowardGoal(70, 71, 76)).toBe(true);
    expect(isTowardGoal(70, 69.5, 76)).toBe(false);
  });
  test('no goal never counts', () => {
    expect(isTowardGoal(80, 79, null)).toBe(false);
  });
});
