import { describe, expect, test } from 'bun:test';

import { canContinueStep } from './onboarding';

describe('canContinueStep', () => {
  test('step 2 needs an experience choice', () => {
    expect(canContinueStep(2, { experience: null, goals: [] })).toBe(false);
    expect(canContinueStep(2, { experience: 'beginner', goals: [] })).toBe(true);
  });

  test('step 3 needs at least one goal', () => {
    expect(canContinueStep(3, { experience: null, goals: [] })).toBe(false);
    expect(canContinueStep(3, { experience: null, goals: ['muscle'] })).toBe(true);
  });

  test('units and frequency steps are always continuable', () => {
    expect(
      canContinueStep(1, {
        experience: null,
        goals: [],
        units: { weightUnit: 'kg', distanceUnit: 'km', lengthUnit: 'cm' },
      }),
    ).toBe(true);
    expect(canContinueStep(4, { experience: null, goals: [] })).toBe(true);
  });
});
