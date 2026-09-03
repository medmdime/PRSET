import { Redirect } from 'expo-router';

import { useSettings } from '@/store/settings';

// Splash gate (ticket T-070): decides in < 1 s where to go. A finished
// onboarding never sees it again; otherwise resume at the stored step.
export default function Index() {
  const onboardingDone = useSettings((s) => s.onboardingDone);
  const onboardingStep = useSettings((s) => s.onboardingStep);
  const questionnaireStep = useSettings((s) => s.questionnaireStep);

  if (onboardingDone) return <Redirect href="/(tabs)/workout" />;
  switch (onboardingStep ?? 'intro') {
    case 'profile':
      return <Redirect href="/onboarding/profile" />;
    case 'questionnaire':
      return <Redirect href={{ pathname: '/onboarding/questionnaire', params: { step: String(questionnaireStep) } }} />;
    case 'permissions':
      return <Redirect href="/onboarding/permissions" />;
    case 'import':
      return <Redirect href="/onboarding/import" />;
    case 'backup':
      return <Redirect href="/onboarding/backup" />;
    case 'done':
      return <Redirect href="/onboarding/done" />;
    case 'intro':
    default:
      return <Redirect href="/onboarding/intro" />;
  }
}
