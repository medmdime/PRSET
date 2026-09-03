import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** Done 0.11 (spec 01 §0.11): two doors, onboardingDone written on the CTA. */
export default function DoneScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const set = useSettings((s) => s.set);

  useEffect(() => {
    set({ onboardingStep: 'done' });
  }, [set]);

  const finish = (href: '/(tabs)/workout' | '/(tabs)/routines') => {
    set({ onboardingDone: true, onboardingStep: 'done' });
    router.replace(href);
  };

  return (
    <OnboardingShell
      showBack={false}
      primaryTitle={t('onboarding.done.startWorkout')}
      onPrimary={() => finish('/(tabs)/workout')}
      secondaryTitle={t('onboarding.done.explorePrograms')}
      onSecondary={() => finish('/(tabs)/routines')}
    >
      <View style={styles.hero}>
        <Text variant="hLg" align="center">
          💪
        </Text>
        <Text variant="hLg" align="center" accessibilityRole="header">
          {t('onboarding.letsGo')}
        </Text>
        <Text variant="body" tone="t2" align="center">
          {t('onboarding.done.body')}
        </Text>
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
});
