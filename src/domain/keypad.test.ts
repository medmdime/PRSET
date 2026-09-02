import { describe, expect, test } from 'bun:test';

import { applyKey, digitsFromDuration, durationFromDigits, formatDigitsToMSS, nextFocus, parseDraft, stepValue } from './keypad';

describe('applyKey', () => {
  test('typing 8,2, comma, 5', () => {
    let d = '';
    d = applyKey(d, '8', { decimal: true });
    d = applyKey(d, '2', { decimal: true });
    d = applyKey(d, ',', { decimal: true });
    d = applyKey(d, '5', { decimal: true });
    expect(d).toBe('82,5');
  });
  test('leading zeros', () => {
    expect(applyKey('0', '0', { decimal: true })).toBe('0');
    expect(applyKey('0', '5', { decimal: true })).toBe('5');
    expect(applyKey('', '0', { decimal: true })).toBe('0');
  });
  test('second comma ignored', () => {
    let d = '82,5';
    d = applyKey(d, ',', { decimal: true });
    expect(d).toBe('82,5');
  });
  test('max 2 decimals', () => {
    let d = '82,55';
    d = applyKey(d, '5', { decimal: true });
    expect(d).toBe('82,55');
  });
  test('comma disabled for integer fields', () => {
    expect(applyKey('12', ',', { decimal: false })).toBe('12');
  });
  test('backspace on empty', () => {
    expect(applyKey('', 'back', { decimal: true })).toBe('');
    expect(applyKey('82,5', 'back', { decimal: true })).toBe('82,');
  });
  test('backspace removes last char', () => {
    expect(applyKey('82,', 'back', { decimal: true })).toBe('82');
  });
});

describe('parseDraft', () => {
  test('parses comma decimal', () => {
    expect(parseDraft('82,5')).toBeCloseTo(82.5);
    expect(parseDraft('0,5')).toBeCloseTo(0.5);
  });
  test('null for empty or trailing comma', () => {
    expect(parseDraft('')).toBeNull();
    expect(parseDraft('82,')).toBeNull();
    expect(parseDraft(',')).toBeNull();
  });
});

describe('stepValue', () => {
  test('steps weight with 2.5', () => {
    expect(stepValue(80, 2.5, 1)).toBeCloseTo(82.5);
    expect(stepValue(80, 2.5, -1)).toBeCloseTo(77.5);
  });
  test('from empty starts from placeholder', () => {
    expect(stepValue(null, 2.5, 1, 80)).toBeCloseTo(82.5);
    expect(stepValue(null, 2.5, -1, 80)).toBeCloseTo(77.5);
  });
  test('from empty without placeholder starts from 0', () => {
    expect(stepValue(null, 1, 1)).toBe(1);
  });
});

describe('duration helpers', () => {
  test('durationFromDigits', () => {
    expect(durationFromDigits('1')).toBe(1);
    expect(durationFromDigits('13')).toBe(13);
    expect(durationFromDigits('130')).toBe(90);
    expect(durationFromDigits('1234')).toBe(12 * 60 + 34);
  });
  test('digitsFromDuration', () => {
    expect(digitsFromDuration(90)).toBe('130');
    expect(digitsFromDuration(0)).toBe('0');
    expect(digitsFromDuration(61)).toBe('101');
  });
  test('formatDigitsToMSS', () => {
    expect(formatDigitsToMSS('1')).toBe('0:01');
    expect(formatDigitsToMSS('130')).toBe('1:30');
    expect(formatDigitsToMSS('0')).toBe('0:00');
  });
});

describe('nextFocus', () => {
  test('walks columns', () => {
    expect(nextFocus([{ key: 'weight' }, { key: 'reps' }], 'weight')).toBe('reps');
    expect(nextFocus([{ key: 'weight' }, { key: 'reps' }], 'reps')).toBe('validate');
  });
  test('duration single', () => {
    expect(nextFocus([{ key: 'duration' }], 'duration')).toBe('validate');
  });
  test('cardio', () => {
    expect(nextFocus(['distance', 'duration'], 'distance')).toBe('duration');
    expect(nextFocus(['distance', 'duration'], 'duration')).toBe('validate');
  });
});
