import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, interpolateColor, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoggerScreenContent } from '@/components/logger/LoggerScreenContent';
import { MiniWorkoutRow } from '@/components/logger/MinimisedWorkoutBanner';
import { AppBackground } from '@/components/ui/AppBackground';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { snapProgress } from '@/domain/overlay';
import { rubberBandSlider } from '@/domain/photos';
import { TAB_BAR_HEIGHT } from '@/store/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadows, space } from '@/theme/tokens';

// I-001: the logger is ONE modal component with two states (Apple Music
// mini-player pattern). Full = the whole screen (top inset respected, radius
// 0); mini = a floating 72-pt card, space.md from the screen edges,
// radius.card, space.sm above the tab bar. `progress` (0 = mini, 1 = full)
// drives top/bottom/left/right/radius/color; below 0.5 only the compact row
// is mounted. Tokens carry no `elevation.raised`, so the mini card uses the
// shared raised shadow (`shadows.tabDisc`).
const MINI_HEIGHT = 72;
/** Finger travel mapping a full minimise/maximise drag (pt). */
const DRAG_RANGE = 400;

export function WorkoutOverlay() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const { progress, present, minimise, isPresented } = useWorkoutPresentation();
  // Gesture scratch + a derived mirror of progress for the animated style.
  const dragStart = useSharedValue(1);
  const live = useDerivedValue(() => progress.get());
  // React-side mirror of the mini/full threshold: the full content is not
  // mounted in mini (progress < 0.5 → mini row).
  const [mini, setMini] = useState(true);
  useAnimatedReaction(
    () => progress.get() < 0.5,
    (isMini, prev) => {
      if (prev === null || isMini !== prev) scheduleOnRN(setMini, isMini);
    },
  );

  const miniBottom = TAB_BAR_HEIGHT + insets.bottom + space.sm;
  const miniTop = screenH - miniBottom - MINI_HEIGHT;

  const veilStyle = useAnimatedStyle(() => ({ opacity: 1 - live.get() }));
  const animatedStyle = useAnimatedStyle(() => {
    const v = live.get();
    return {
      top: interpolate(v, [0, 1], [miniTop, insets.top]),
      bottom: interpolate(v, [0, 1], [miniBottom, 0]),
      left: interpolate(v, [0, 1], [space.md, 0]),
      right: interpolate(v, [0, 1], [space.md, 0]),
      borderRadius: interpolate(v, [0, 1], [radius.card, 0]),
      borderColor: interpolateColor(v, [0, 1], [c.line, c.bg]),
    };
  });

  // A pan on the grabber strip (top of the full state) drags progress down,
  // rubber-banded past the ends; release snaps to 0 or 1 by
  // velocity/position. The snap itself goes through present()/minimise() so
  // reduced motion (withTiming 200 ms) and the snap haptic stay in one place.
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-15, 15])
    .onBegin(() => {
      'worklet';
      dragStart.set(progress.get());
    })
    .onUpdate((e) => {
      'worklet';
      // Finger down (translationY > 0) shrinks the overlay towards mini (I-018: the sign was inverted).
      progress.set(rubberBandSlider(dragStart.get() - e.translationY / DRAG_RANGE, 1));
    })
    .onFinalize((e) => {
      // I-019: `onFinalize` instead of `onEnd` — when the list underneath wins
      // the touch the pan is cancelled, `onEnd` never fires and the card was
      // left halfway. Finalize runs on end AND cancel, so the card always
      // snaps to mini or full.
      'worklet';
      const target = snapProgress(progress.get(), e.velocityY);
      if (target === 1) scheduleOnRN(present);
      else scheduleOnRN(minimise);
    });

  if (!isPresented) return null;

  return (
    // J-001: the full state is transparent with its own background copy; the
    // mini card stays opaque over the tab content.
    <Animated.View style={[styles.overlay, { backgroundColor: mini ? c.bg : 'transparent' }, animatedStyle]}>
      {mini ? null : <AppBackground />}
      {/* I-017: the dark `s2` token is a translucent veil meant to sit on `bg` — layered here so the mini card is opaque over content. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.s2 }, veilStyle]} />
      {mini ? (
        <MiniWorkoutRow onPress={present} />
      ) : (
        <View style={styles.full}>
          <LoggerScreenContent />
          <GestureDetector gesture={pan}>
            <View style={styles.grabberHit}>
              <View style={[styles.grabber, { backgroundColor: c.t4 }]} />
            </View>
          </GestureDetector>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    zIndex: 10,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: shadows.tabDisc,
  },
  full: { flex: 1 },
  // Grabber strip over the header padding: dragging it minimises the overlay.
  grabberHit: { position: 'absolute', top: 0, left: 0, right: 0, height: 28, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 36, height: 4, borderRadius: 2, opacity: 0.6 },
});
