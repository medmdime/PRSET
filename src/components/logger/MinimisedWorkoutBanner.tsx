import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, withSpring, runOnJS } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { DRAG_HYSTERESIS_PT, projectToAnchor, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { TAB_BAR_HEIGHT, useUiStore } from '@/store/ui';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { formatChrono } from '@/domain/calc';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';

export function MinimisedWorkoutBanner() {
  const { t } = useTranslation();
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const workout = useActiveWorkout((s) => s.workout);
  const chrono = useChrono();
  const { expand, progress } = useWorkoutPresentation();
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  const setBannerHeight = useUiStore((s) => s.setBannerHeight);

  React.useEffect(() => {
    if (workout) setBannerHeight(56);
    else setBannerHeight(0);
  }, [workout, setBannerHeight]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -progress.get() * 20 }],
    opacity: 1 - progress.get() * 0.5,
  }));

  if (!workout) return null;

  const pan = Gesture.Pan()
    .activeOffsetY([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
    .onUpdate((e) => {
      const p = Math.max(0, Math.min(1, -e.translationY / 300));
      progress.set(p);
    })
    .onEnd((e) => {
      const target = projectToAnchor(progress.get() * 300, -e.velocityY, [0, 300]) === 0 ? 0 : 1;
      progress.set(withSpring(target, spring('workoutBanner')));
      if (target === 1) runOnJS(expand)();
    });

  const tap = Gesture.Tap().onEnd(() => runOnJS(expand)());

  const composed = Gesture.Exclusive(pan, tap);

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[styles.container, { height: 56, backgroundColor: c.chrome, borderTopColor: c.line }, animatedStyle]}>
        <BlurView intensity={20} tint={scheme === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('workout.banner.a11y', { title: workout.title, time: chrono })} style={styles.row} onPress={expand}>
          <View style={[styles.dot, { backgroundColor: c.success }]} />
          <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
            {workout.title}
          </Text>
          <Text variant="num" tabular>
            {chrono}
          </Text>
          <Text tone="t3">▲</Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 0, right: 0, bottom: 56, borderTopWidth: StyleSheet.hairlineWidth, justifyContent: 'center', zIndex: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 56 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
