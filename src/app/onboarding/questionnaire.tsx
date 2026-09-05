import { getLocales } from 'expo-localization';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ExperienceStep } from '@/components/onboarding/ExperienceStep';
import { FrequencyStep } from '@/components/onboarding/FrequencyStep';
import { GoalsStep } from '@/components/onboarding/GoalsStep';
import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { UnitsStep } from '@/components/onboarding/UnitsStep';
import { canContinueStep } from '@/domain/onboarding';
import { useSettings } from '@/store/settings';

type QStep = 1 | 2 | 3 | 4;

function parseStep(raw: string | undefined): QStep {
  const n = Number(raw);
  if (n === 2 || n === 3 || n === 4) return n;
  return 1;
}

/** Questionnaire 0.8 (spec 01 §0.8): 4 sub-steps, units required, 2–3 skippable. */
export default function QuestionnaireScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string }>();
  const step = parseStep(Array.isArray(params.step) ? params.step[0] : params.step);
  const set = useSettings((s) => s.set);
  const experience = useSettings((s) => s.experience);
  const goals = useSettings((s) => s.goals);
  const weightUnit = useSettings((s) => s.weightUnit);
  const distanceUnit = useSettings((s) => s.distanceUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);

  useEffect(() => {
    const prev = useSettings.getState().onboardingStep;
    if (prev !== 'questionnaire') {
      // Fresh arrival: pre-select units from the device locale (US → lb/mi/in).
      const region = getLocales()[0]?.regionCode;
      const us = region === 'US';
      set({
        weightUnit: us ? 'lb' : 'kg',
        distanceUnit: us ? 'mi' : 'km',
        lengthUnit: us ? 'in' : 'cm',
      });
    }
    set({ onboardingStep: 'questionnaire', questionnaireStep: step });
  }, [set, step]);

  const goNext = () => {
    if (step < 4) {
      const next = (step + 1) as QStep;
      set({ questionnaireStep: next });
      router.push({ pathname: '/onboarding/questionnaire', params: { step: String(next) } });
    } else {
      set({ onboardingStep: 'permissions' });
      router.push('/onboarding/permissions');
    }
  };

  return (
    <OnboardingShell
      stepLabel={t('onboarding.stepOf', { step, total: 4 })}
      progress={step / 4}
      primaryTitle={t('common.continue')}
      onPrimary={goNext}
      primaryDisabled={
        step === 2 || step === 3
          ? !canContinueStep(step, { experience, goals, units: { weightUnit, distanceUnit, lengthUnit } })
          : undefined
      }
      secondaryTitle={step === 2 || step === 3 ? t('common.skip') : undefined}
      onSecondary={step === 2 || step === 3 ? goNext : undefined}
    >
      {step === 1 ? <UnitsStep /> : null}
      {step === 2 ? <ExperienceStep /> : null}
      {step === 3 ? <GoalsStep /> : null}
      {step === 4 ? <FrequencyStep /> : null}
    </OnboardingShell>
  );
}
