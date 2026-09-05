import { describe, expect, test } from 'bun:test';

import { resolveOnboardingTarget } from './onboarding';

describe('resolveOnboardingTarget', () => {
  test('fresh install (onboardingDone: false) opens intro', () => {
    expect(
      resolveOnboardingTarget({ onboardingDone: false, onboardingStep: null, questionnaireStep: 1 }),
    ).toEqual({ route: 'intro' });
  });
  test('a user with onboardingDone: true never sees onboarding', () => {
    for (const step of ['intro', 'profile', 'questionnaire', 'permissions', 'import', 'backup', 'support', 'done'] as const) {
      expect(
        resolveOnboardingTarget({ onboardingDone: true, onboardingStep: step, questionnaireStep: 3 }),
      ).toEqual({ route: 'workout' });
    }
  });
  test('killed on questionnaire step 3 resumes at step 3', () => {
    expect(
      resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'questionnaire', questionnaireStep: 3 }),
    ).toEqual({ route: 'questionnaire', step: 3 });
  });
  test('every stored step maps to its route', () => {
    expect(resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'profile', questionnaireStep: 1 })).toEqual({
      route: 'profile',
    });
    expect(
      resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'permissions', questionnaireStep: 4 }),
    ).toEqual({ route: 'permissions' });
    expect(resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'import', questionnaireStep: 1 })).toEqual({
      route: 'import',
    });
    expect(resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'backup', questionnaireStep: 1 })).toEqual({
      route: 'backup',
    });
    expect(resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'support', questionnaireStep: 1 })).toEqual({
      route: 'support',
    });
    expect(resolveOnboardingTarget({ onboardingDone: false, onboardingStep: 'done', questionnaireStep: 1 })).toEqual({
      route: 'done',
    });
  });
});
