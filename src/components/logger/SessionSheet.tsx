import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { DockedSessionBar } from '@/components/logger/DockedSessionBar';
import { LoggerScreenContent } from '@/components/logger/LoggerScreenContent';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { TAB_BAR_HEIGHT } from '@/components/navigation/BannerSlot';
import { AppBackground } from '@/components/ui/AppBackground';
import {
  SESSION_BAR_HEIGHT,
  contentOpacity,
  dockedOpacity,
  listDragMovesSheet,
  progressFromDrag,
  releaseTarget,
  sheetHeight,
  sheetOffset,
  sheetTravel,
  tabBarCover,
  velocityInProgress,
} from '@/domain/session-sheet';
import { haptics } from '@/lib/haptics';
import { useUiStore } from '@/store/ui';
import { ids } from '@/testing/ids';
import { sessionSheetSpring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** Vertical movement before the gesture is taken as a drag rather than a tap. */
const DRAG_SLOP = 8;
/** Horizontal movement that hands the touch to a set row (swipe to delete). */
const SIDEWAYS_SLOP = 16;
const REDUCED_MOTION_MS = 200;

/**
 * The session, as one sheet above the tab navigator.
 *
 * Docked, only its top bar shows, resting on the tab bar. Dragged or tapped,
 * the same sheet rises under the finger until its top edge is below the
 * status bar; the tab bar is covered on the way and the screen behind dims.
 * It is never resized and nothing is swapped for something else: every visual is
 * a function of `progress` (see `src/domain/session-sheet.ts`), animated with
 * transforms and opacity only so the gesture never leaves the UI thread.
 *
 * Layers, back to front: the dim, a clip that ends at the tab bar while the
 * sheet is docked, and inside it the sheet with the session content and the
 * docked bar cross-fading on top of each other.
 */
export function SessionSheet() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { progress, listScrollY, sheetDragging, sheetHeaderHeight, listGesture, present, isPresented, pastRequest } = useWorkoutPresentation();
  const setBannerHeight = useUiStore((s) => s.setBannerHeight);
  const setSessionOpen = useUiStore((s) => s.setSessionOpen);

  const tabBar = TAB_BAR_HEIGHT + insets.bottom;
  const geometry = useMemo(() => ({ screenHeight, topInset: insets.top, tabBarHeight: tabBar }), [screenHeight, insets.top, tabBar]);
  const height = sheetHeight(geometry);
  const travel = sheetTravel(geometry);

  // Scratch values of the gesture in progress.
  const startProgress = useSharedValue(0);
  const startedOnHeader = useSharedValue(false);
  const dragOrigin = useSharedValue(0);

  // Which half the sheet is in: decides who receives touches. Flips twice per
  // open/close, so it can be React state.
  const [open, setOpen] = useState(false);
  useAnimatedReaction(
    () => progress.get() >= 0.5,
    (isOpen, was) => {
      // `was` is null on the first run: the state already matches (docked).
      if (was !== null && isOpen !== was) scheduleOnRN(setOpen, isOpen);
    },
  );

  // While the sheet is open the tabs under it are covered: they must not be
  // reachable by VoiceOver, TalkBack or a test driver either.
  useEffect(() => {
    setSessionOpen(isPresented && open);
    return () => setSessionOpen(false);
  }, [isPresented, open, setSessionOpen]);

  // Screens under the docked bar leave room for it at the end of their lists.
  useEffect(() => {
    setBannerHeight(isPresented ? SESSION_BAR_HEIGHT : 0);
    return () => setBannerHeight(0);
  }, [isPresented, setBannerHeight]);

  // The dim behind the sheet is the scrim token, faded in with the sheet.
  const backdropStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, progress.get())) }));
  // The clip is the window the sheet is seen through. Docked, it ends at the
  // top of the tab bar; it opens downwards as the sheet rises. It is moved, not
  // resized, and the sheet inside is moved back by the same amount.
  const clipStyle = useAnimatedStyle(() => {
    const hidden = tabBar - tabBarCover(progress.get(), travel, tabBar);
    return { transform: [{ translateY: -hidden }] };
  });
  const sheetStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const hidden = tabBar - tabBarCover(p, travel, tabBar);
    return { transform: [{ translateY: sheetOffset(p, travel) + hidden }] };
  });
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity(progress.get()) }));
  const dockedStyle = useAnimatedStyle(() => ({ opacity: dockedOpacity(progress.get()) }));

  const pan = useMemo(() => {
    const gesture = Gesture.Pan().activeOffsetY([-DRAG_SLOP, DRAG_SLOP]).failOffsetX([-SIDEWAYS_SLOP, SIDEWAYS_SLOP]);
    // iOS: the pan runs alongside the list's own scroll, so one movement can
    // bring the list back to its top and then carry the sheet down.
    // Android: with that relation the pan never activates. Without it the
    // list keeps any drag it can scroll with, and a pull at the top of the
    // list — which it cannot scroll with — reaches the sheet.
    if (Platform.OS === 'ios') gesture.simultaneousWithExternalGesture(listGesture);
    return gesture
      .onBegin((e) => {
        'worklet';
        // Touching the sheet while it moves takes it where it is.
        cancelAnimation(progress);
        startProgress.set(progress.get());
        startedOnHeader.set(e.y <= Math.max(SESSION_BAR_HEIGHT, sheetHeaderHeight.get()));
        sheetDragging.set(false);
      })
      .onUpdate((e) => {
        'worklet';
        if (!sheetDragging.get()) {
          const takes = startedOnHeader.get() || listDragMovesSheet(startProgress.get(), listScrollY.get(), e.translationY);
          if (!takes) return;
          // From here the sheet follows the finger; what the finger did
          // before (scrolling the list back to its top) does not count.
          sheetDragging.set(true);
          dragOrigin.set(startProgress.get() >= 1 && !startedOnHeader.get() ? e.translationY : 0);
        }
        progress.set(progressFromDrag(startProgress.get(), e.translationY - dragOrigin.get(), travel));
      })
      .onFinalize((e) => {
        'worklet';
        if (!sheetDragging.get()) return;
        sheetDragging.set(false);
        const target = releaseTarget(progress.get(), e.velocityY, travel);
        if ((target === 1) !== startProgress.get() >= 0.5) scheduleOnRN(haptics.light);
        if (reduced) progress.set(withTiming(target, { duration: REDUCED_MOTION_MS, reduceMotion: ReduceMotion.Never }));
        else progress.set(withSpring(target, sessionSheetSpring(velocityInProgress(e.velocityY, travel))));
      });
  }, [dragOrigin, listGesture, listScrollY, progress, reduced, sheetDragging, sheetHeaderHeight, startProgress, startedOnHeader, travel]);

  if (!isPresented) {
    // No workout: nothing to show, except the date sheet of "log a past
    // workout", which the session content owns.
    return pastRequest ? <LoggerScreenContent /> : null;
  }

  return (
    <View pointerEvents="box-none" style={styles.host}>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[styles.backdrop, { backgroundColor: c.scrim }, backdropStyle]} />
      <Animated.View pointerEvents="box-none" style={[styles.clip, clipStyle]}>
        <GestureDetector gesture={pan}>
          <Animated.View
            testID={ids.session.sheet}
            accessibilityViewIsModal={open}
            style={[styles.sheet, { top: insets.top, height, backgroundColor: c.bg, borderColor: c.line }, sheetStyle]}
          >
            <AppBackground />
            <Animated.View collapsable={false} pointerEvents={open ? 'auto' : 'none'} style={[styles.fill, contentStyle]}>
              <LoggerScreenContent />
            </Animated.View>
            <Animated.View collapsable={false} pointerEvents={open ? 'none' : 'auto'} style={[styles.docked, { backgroundColor: c.bg }, dockedStyle]}>
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.s2 }]} />
              <DockedSessionBar onPress={present} />
            </Animated.View>
            <View pointerEvents="none" style={styles.grabberRow}>
              <View style={[styles.grabber, { backgroundColor: c.t4 }]} />
            </View>
          </Animated.View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  clip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  fill: { flex: 1 },
  docked: { position: 'absolute', top: 0, left: 0, right: 0, height: SESSION_BAR_HEIGHT },
  grabberRow: { position: 'absolute', top: 6, left: 0, right: 0, alignItems: 'center' },
  grabber: { width: 36, height: 5, borderRadius: radius.pill, opacity: 0.6 },
});
