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
import { TAB_BAR_HEIGHT } from '@/components/navigation/BannerSlot';
import { snapProgress } from '@/domain/overlay';
import { rubberBandSlider } from '@/domain/photos';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadows, space } from '@/theme/tokens';

// K-004: the logger is ONE modal component with two layers, both driven by
// `progress` (0 = mini, 1 = full) with transforms only (Apple Music
// mini-player pattern — never top/left/right/bottom in an animated style,
// which re-runs layout every frame):
// (a) the full sheet, absolutely positioned full-screen, with
// `transform: [{ translateY }, { scale }]` + `borderRadius` derived from
// progress (1 → identity, 0 → shrunk towards the mini frame); mounted only
// while progress > 0.02. First presentation slides up from the screen bottom
// (`presentedOnce` false → translateY from screenH); later expands morph out
// of the mini card (scale + translateY, radius follows).
// (b) the mini card at its fixed frame (72-pt card, space.md from the edges,
// space.sm above the tab bar) with `opacity: 1 − progress`. Tokens carry no
// `elevation.raised`, so the mini card uses the shared raised shadow
// (`shadows.tabDisc`). Each layer takes pointerEvents only while visible.
const MINI_HEIGHT = 72;
/** Finger travel mapping a full minimise/maximise drag (pt). */
const DRAG_RANGE = 400;

export function WorkoutOverlay() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const { progress, present, minimise, isPresented, presentedOnce } = useWorkoutPresentation();
  // Gesture scratch + a derived mirror of progress for the animated style.
  const dragStart = useSharedValue(1);
  const live = useDerivedValue(() => progress.get());
  // React-side mirrors of the progress thresholds: pointer-events follow the
  // mini/full half-point, while the full layer stays mounted until it has
  // shrunk to the mini card (progress ≤ 0.02).
  const [mini, setMini] = useState(true);
  const [showFull, setShowFull] = useState(false);
  useAnimatedReaction(
    () => progress.get() < 0.5,
    (isMini, prev) => {
      if (prev === null || isMini !== prev) scheduleOnRN(setMini, isMini);
    },
  );
  useAnimatedReaction(
    () => progress.get() > 0.02,
    (visible, prev) => {
      if (prev === null || visible !== prev) scheduleOnRN(setShowFull, visible);
    },
  );
  // The first slide-up ends at full with the flag still false (both mappings
  // are identity at 1, so flipping here is seamless); every later expand
  // morphs out of the mini card instead.
  const markPresented = () => {
    presentedOnce.set(true);
  };
  useAnimatedReaction(
    () => progress.get() >= 0.99,
    (isFull, prev) => {
      if (isFull && isFull !== prev) scheduleOnRN(markPresented);
    },
  );

  const miniBottom = TAB_BAR_HEIGHT + insets.bottom + space.sm;
  const miniTop = screenH - miniBottom - MINI_HEIGHT;
  // Collapsed pose of the full sheet: uniform width match with the mini card,
  // centred on the mini frame (translate first, then scale — skill order).
  const fullH = screenH - insets.top;
  const collapsedScale = (screenW - space.md * 2) / screenW;
  const collapsedY = miniTop + MINI_HEIGHT / 2 - (insets.top + fullH / 2);

  const fullStyle = useAnimatedStyle(() => {
    const v = live.get();
    const translateY = presentedOnce.get()
      ? interpolate(v, [0, 1], [collapsedY, 0])
      : interpolate(v, [0, 1], [screenH, 0]);
    const scale = presentedOnce.get() ? interpolate(v, [0, 1], [collapsedScale, 1]) : 1;
    return {
      transform: [{ translateY }, { scale }],
      borderRadius: interpolate(v, [0, 1], [radius.card, 0]),
      borderColor: interpolateColor(v, [0, 1], [c.line, c.bg]),
    };
  });
  const miniStyle = useAnimatedStyle(() => {
    const v = live.get();
    // The mini row cross-fades in while the sheet shrinks onto it, sinking
    // slightly as the full state takes over.
    const translateY = interpolate(v, [0, 1], [0, 12]);
    return { opacity: 1 - v, transform: [{ translateY }] };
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
    // mini card stays opaque (c.bg + the dark `s2` veil, translucent by design
    // — layered here so the mini card is opaque over content) over the tab content.
    <View pointerEvents="box-none" style={styles.host}>
      {showFull ? (
        <Animated.View pointerEvents={mini ? 'none' : 'auto'} style={[styles.fullLayer, { top: insets.top }, fullStyle]}>
          <AppBackground />
          <View style={styles.full}>
            <LoggerScreenContent />
            <GestureDetector gesture={pan}>
              <View style={styles.grabberHit}>
                <View style={[styles.grabber, { backgroundColor: c.t4 }]} />
              </View>
            </GestureDetector>
          </View>
        </Animated.View>
      ) : null}
      <Animated.View
        pointerEvents={mini ? 'auto' : 'none'}
        style={[styles.miniLayer, { top: miniTop, backgroundColor: c.bg, borderColor: c.line }, miniStyle]}
      >
        {/* I-017: the dark `s2` token is a translucent veil meant to sit on `bg` — layered here so the mini card is opaque over content. */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.s2 }]} />
        <MiniWorkoutRow onPress={present} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  fullLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniLayer: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    height: MINI_HEIGHT,
    zIndex: 2,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.card,
    boxShadow: shadows.tabDisc,
  },
  full: { flex: 1 },
  // Grabber strip over the header padding: dragging it minimises the overlay.
  grabberHit: { position: 'absolute', top: 0, left: 0, right: 0, height: 28, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 36, height: 4, borderRadius: 2, opacity: 0.6 },
});
