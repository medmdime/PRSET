import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { IconChevronUp } from '@/components/ui/icons';
import { projectToAnchor, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { useUiStore } from '@/store/ui';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';

export function MinimisedWorkoutBanner() {
  const { t } = useTranslation();
  const { c, scheme, a11y } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  // The header chrono keeps ticking here: same useChrono store subscription.
  const chrono = useChrono();
  // H-007: the logger card is natively dismissed (pull down / ✕ / back) and
  // this 56-pt banner takes over above the tab bar; tap (or drag up)
  // presents /logger again from the bottom, natively.
  const { expand } = useWorkoutPresentation();
  const setBannerHeight = useUiStore((s) => s.setBannerHeight);
  const dragY = useSharedValue(0);

  React.useEffect(() => {
    if (workout) setBannerHeight(56);
    else setBannerHeight(0);
  }, [workout, setBannerHeight]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.get() }],
  }));

  if (!workout) return null;

  const pan = Gesture.Pan()
    .activeOffsetY(-10)
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      dragY.set(Math.min(0, e.translationY));
    })
    .onEnd((e) => {
      const target = projectToAnchor(dragY.get(), e.velocityY, [0, -300]);
      if (target === -300) {
        dragY.set(withSpring(0, spring('workoutBanner', { velocity: e.velocityY })));
        scheduleOnRN(expand);
      } else {
        dragY.set(withSpring(0, spring('workoutBanner', { velocity: e.velocityY })));
      }
    });

  const tap = Gesture.Tap().onEnd(() => scheduleOnRN(expand));

  const composed = Gesture.Exclusive(pan, tap);

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[styles.container, { height: 56, backgroundColor: a11y.reduceTransparency ? c.bg : c.chrome, borderTopColor: c.line }, animatedStyle]}>
        {a11y.reduceTransparency ? null : (
          <BlurView intensity={24} tint={scheme === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={t('workout.banner.a11y', { title: workout.title, time: chrono })} style={styles.row} onPress={expand}>
          <View style={[styles.dot, { backgroundColor: c.success }]} />
          <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
            {workout.title}
          </Text>
          <Text variant="num" tabular tone="t3">
            {chrono}
          </Text>
          <IconChevronUp size={16} color={c.t3} />
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, borderTopWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, height: 56 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
