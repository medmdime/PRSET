import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { spring } from '@/theme/motion';
import { space } from '@/theme/tokens';

/** Done 0.11 (spec 01 §0.11): two doors, onboardingDone written on mount. */
export default function DoneScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const rise = useSharedValue(reduceMotion ? 0 : 12);

  // H-022: only the resume step is recorded on mount. `onboardingDone` flips
  // the root `Stack.Protected` guard, which unmounts the whole onboarding
  // group — setting it here removed this screen before its first frame, so
  // nobody ever saw the hero. The two doors set it right before leaving
  // (same pattern as the restore outcome in backup.tsx).
  useEffect(() => {
    set({ onboardingStep: 'done' });
  }, [set]);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.set(withSpring(1, spring('ui')));
    rise.set(withSpring(0, spring('ui')));
  }, [opacity, rise, reduceMotion]);

  const animatedTitle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: rise.get() }],
  }));

  return (
    <OnboardingShell
      showBack={false}
      primaryTitle={t('onboarding.done.startWorkout')}
      onPrimary={() => {
        set({ onboardingDone: true });
        router.replace('/(tabs)/(workout)/workout');
      }}
      secondaryTitle={t('onboarding.done.explorePrograms')}
      onSecondary={() => {
        set({ onboardingDone: true });
        // The tabs first, then the programs on top: going back lands on Séance.
        router.replace('/(tabs)/(workout)/workout');
        router.push('/routine/programs');
      }}
    >
      <View style={styles.hero}>
        {/* K-002: no canvas — the root app background shows through;
            spring on the title only (fade + slight rise). */}
        <Animated.View style={animatedTitle}>
          <Text variant="hLg" align="center" accessibilityRole="header">
            {t('onboarding.letsGo')}
          </Text>
        </Animated.View>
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
