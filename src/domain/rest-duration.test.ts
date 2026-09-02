import { describe, expect, test } from 'bun:test';

import { resolveRestDuration } from './rest-duration';

describe('resolveRestDuration', () => {
  test('priority order global < pref < workout < oneOff', () => {
    expect(resolveRestDuration(null, null, null, 120)).toBe(120);
    expect(resolveRestDuration(null, null, 90, 120)).toBe(90);
    expect(resolveRestDuration(null, 60, 90, 120)).toBe(60);
    expect(resolveRestDuration(45, 60, 90, 120)).toBe(45);
  });
  test('oneOff overrides all', () => {
    expect(resolveRestDuration(30, null, null, 120)).toBe(30);
  });
  test('workout overrides pref', () => {
    expect(resolveRestDuration(null, 75, 90, 120)).toBe(75);
  });
});
