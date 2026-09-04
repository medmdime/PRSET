// Onboarding splash-gate decision (ticket T-070, screen spec 01 §0.1).
// Pure: the route index.tsx renders from this, bun tests pin the mapping.

import type { OnboardingStep } from '@/store/settings';

export type QuestionnaireStep = 1 | 2 | 3 | 4;

export type OnboardingTarget =
  | { route: 'workout' }
  | { route: 'intro' | 'profile' | 'permissions' | 'import' | 'backup' | 'support' | 'done' }
  | { route: 'questionnaire'; step: QuestionnaireStep };

/** Where the splash gate sends the user (spec 01 §0.1, ticket T-070). */
export function resolveOnboardingTarget(state: {
  onboardingDone: boolean;
  onboardingStep: OnboardingStep | null;
  questionnaireStep: QuestionnaireStep;
}): OnboardingTarget {
  if (state.onboardingDone) return { route: 'workout' };
  switch (state.onboardingStep ?? 'intro') {
    case 'profile':
      return { route: 'profile' };
    case 'questionnaire':
      return { route: 'questionnaire', step: state.questionnaireStep };
    case 'permissions':
      return { route: 'permissions' };
    case 'import':
      return { route: 'import' };
    case 'backup':
      return { route: 'backup' };
    case 'support':
      return { route: 'support' };
    case 'done':
      return { route: 'done' };
    case 'intro':
    default:
      return { route: 'intro' };
  }
}
