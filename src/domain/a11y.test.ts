import { describe, expect, test } from 'bun:test';

import { effectiveA11y } from './a11y';

describe('effectiveA11y', () => {
  test('system on wins regardless of the manual switch', () => {
    expect(effectiveA11y(true, false)).toBe(true);
    expect(effectiveA11y(true, true)).toBe(true);
  });
  test('manual opt-in wins when the system switch is off', () => {
    expect(effectiveA11y(false, true)).toBe(true);
  });
  test('off only when both are off', () => {
    expect(effectiveA11y(false, false)).toBe(false);
  });
});
