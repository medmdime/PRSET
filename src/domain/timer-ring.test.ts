import { describe, expect, test } from 'bun:test';

import { platesRemaining } from './timer-ring';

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
