import { describe, expect, test } from 'bun:test';

import { isValidUsername, normalizeUsername } from './username';

describe('username', () => {
  test('normalize lowercases and trims', () => {
    expect(normalizeUsername('  Thomas_R ')).toBe('thomas_r');
  });

  test('accepts thomas_r, rejects Thomas R', () => {
    expect(isValidUsername('thomas_r')).toBe(true);
    expect(isValidUsername('Thomas R')).toBe(false);
  });

  test('rejects too short, too long, accents and dashes', () => {
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('a'.repeat(21))).toBe(false);
    expect(isValidUsername('thomäs')).toBe(false);
    expect(isValidUsername('thomas-r')).toBe(false);
    expect(isValidUsername('')).toBe(false);
  });
});
