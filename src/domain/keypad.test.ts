import { describe, expect, test } from 'bun:test';

import { applyDurationKey, applyKey, digitsFromDuration, draftDisplay, durationFromDigits, formatDigitsToMSS, keypadDismisses, keypadDragOffset, nextFocus, parseDraft, stepValue } from './keypad';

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

// A field that was just focused and still shows its value behaves like
// selected text (M-026): tapping "8" and typing "12" used to give 812.
describe('applyKey on a field that was just focused (replace)', () => {
  const replace = { decimal: true, replace: true };
  test('the first digit replaces the value', () => {
    expect(applyKey('8', '1', { decimal: false, replace: true })).toBe('1');
    expect(applyKey('62,5', '7', replace)).toBe('7');
    expect(applyKey('100', '0', replace)).toBe('0');
  });
  test('typing then continues from the new value', () => {
    let d = applyKey('8', '1', { decimal: false, replace: true });
    d = applyKey(d, '2', { decimal: false });
    expect(d).toBe('12');
  });
  test('backspace empties the field', () => {
    expect(applyKey('62,5', 'back', replace)).toBe('');
  });
  test('the comma starts a new decimal number', () => {
    expect(applyKey('62,5', ',', replace)).toBe('0,');
  });
  test('a key the field does not accept leaves the value as it was', () => {
    expect(applyKey('12', ',', { decimal: false, replace: true })).toBe('12');
  });
});

describe('applyDurationKey', () => {
  test('digits shift in from the right, four at most', () => {
    let d = '';
    for (const k of ['1', '3', '0'] as const) d = applyDurationKey(d, k);
    expect(d).toBe('130');
    expect(formatDigitsToMSS(d)).toBe('1:30');
    expect(applyDurationKey('1234', '5')).toBe('2345');
    expect(applyDurationKey('0', '7')).toBe('7');
  });
  test('backspace removes the last digit and never leaves the field blank', () => {
    expect(applyDurationKey('130', 'back')).toBe('13');
    expect(applyDurationKey('1', 'back')).toBe('0');
  });
  test('the comma does nothing', () => {
    expect(applyDurationKey('130', ',')).toBe('130');
    expect(applyDurationKey('130', ',', { replace: true })).toBe('130');
  });
  test('a field that was just focused: the first digit replaces, backspace resets', () => {
    expect(applyDurationKey('130', '4', { replace: true })).toBe('4');
    expect(applyDurationKey('130', 'back', { replace: true })).toBe('0');
  });
});

describe('draftDisplay', () => {
  test('an empty draft shows nothing, so the cell falls back to its placeholder', () => {
    expect(draftDisplay('weight', '')).toBeNull();
    expect(draftDisplay('duration', '')).toBeNull();
  });
  test('numbers are shown as typed, durations as minutes and seconds', () => {
    expect(draftDisplay('weight', '62,')).toBe('62,');
    expect(draftDisplay('reps', '12')).toBe('12');
    expect(draftDisplay('duration', '130')).toBe('1:30');
  });
});

describe('dragging the keypad away', () => {
  const H = 376;
  test('follows the finger down, never up, never past its height', () => {
    expect(keypadDragOffset(40, H)).toBe(40);
    expect(keypadDragOffset(-30, H)).toBe(0);
    expect(keypadDragOffset(900, H)).toBe(H);
  });
  test('a slow release past a third of the height dismisses, before it comes back', () => {
    expect(keypadDismisses(H / 3 + 1, 0, H)).toBe(true);
    expect(keypadDismisses(H / 3 - 1, 0, H)).toBe(false);
    expect(keypadDismisses(20, 0, H)).toBe(false);
  });
  test('a flick down dismisses from a short drag', () => {
    expect(keypadDismisses(20, 900, H)).toBe(true);
  });
  test('a flick up keeps the keypad even after a long drag', () => {
    expect(keypadDismisses(200, -900, H)).toBe(false);
  });
  test('no height, no dismissal', () => {
    expect(keypadDismisses(50, 2000, 0)).toBe(false);
  });
});
