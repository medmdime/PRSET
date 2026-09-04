import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { GlowBackground } from '@/components/ui/GlowBackground';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spring } from '@/theme/motion';
import { GLOW, radius, space } from '@/theme/tokens';

/** Done 0.11 (spec 01 §0.11): two doors, onboardingDone written on mount. */
export default function DoneScreen() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 2.6);

  // H-022: only the resume step is recorded on mount. `onboardingDone` flips
  // the root `Stack.Protected` guard, which unmounts the whole onboarding
  // group — setting it here removed this screen before its first frame, so
  // nobody ever saw the disc. The two doors set it right before leaving
  // (same pattern as the restore outcome in backup.tsx).
  useEffect(() => {
    set({ onboardingStep: 'done' });
  }, [set]);

  useEffect(() => {
    if (reduceMotion) return;
    scale.set(withSpring(1, spring('slam')));
  }, [scale, reduceMotion]);

  const animatedDisc = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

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
        router.replace('/(tabs)/(routines)/routines');
        router.push('/routine/programs');
      }}
    >
      <View style={styles.hero}>
        {/* H-006: drifting lava glow behind the nappe; the paper disc (H-002, no warm accent) stays the hero. */}
        <GlowBackground />
        <Svg width="100%" height={320} style={styles.nappe}>
          <Defs>
            <LinearGradient id="doneGlow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={GLOW.pink} stopOpacity={1} />
              <Stop offset="1" stopColor={GLOW.pink} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={320} fill="url(#doneGlow)" />
        </Svg>
        <View style={styles.discWrap}>
          <Animated.View style={animatedDisc}>
            <View style={[styles.disc, { backgroundColor: c.primary }]} />
          </Animated.View>
        </View>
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
  nappe: { position: 'absolute', top: 0, left: 0, right: 0 },
  discWrap: { height: 320, width: '100%', alignItems: 'center', justifyContent: 'center' },
  disc: { width: 96, height: 96, borderRadius: radius.avatar },
});
