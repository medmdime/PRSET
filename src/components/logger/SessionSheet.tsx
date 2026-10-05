import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedProps,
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
import { tabBarSolidColor } from '@/components/navigation/AppTabBar';
import { TAB_BAR_HEIGHT } from '@/components/navigation/BannerSlot';
import { AppBackground } from '@/components/ui/AppBackground';
import {
  SESSION_BAR_HEIGHT,
  arrivedAt,
  contentTakesTouches,
  dockedOpacity,
  dragZoneHeight,
  exitOpacity,
  hiddenProgress,
  progressFromDrag,
  releaseTarget,
  sheetHeight,
  sheetOffset,
  sheetTravel,
  velocityInProgress,
} from '@/domain/session-sheet';
import { haptics } from '@/lib/haptics';
import { useLoggerUi } from '@/store/logger-ui';
import { useUiStore } from '@/store/ui';
import { ids } from '@/testing/ids';
import { SESSION_SHEET_REDUCED_MS, sessionSheetSpring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** Vertical movement before the gesture is taken as a drag rather than a tap. */
const DRAG_SLOP = 8;
/** Horizontal movement that gives the touch up. */
const SIDEWAYS_SLOP = 16;

/**
 * The session, as one sheet above the tab navigator.
 *
 * Docked, only its top bar shows, resting on the tab bar. Dragged or tapped,
 * the same sheet rises under the finger until its top edge is below the
 * status bar; the tab bar slides away on the way and the screen behind dims.
 * It is never resized and nothing is swapped for something else: every visual is
 * a function of `progress` (see `src/domain/session-sheet.ts`), animated with
 * transforms and opacity only so the gesture never leaves the UI thread.
 *
 * It is dragged by its top zone only — the grabber and the session header, or
 * the docked bar. Everything below belongs to the list, which scrolls like
 * any list: the two never share a touch.
 *
 * Layers, back to front: the dim, then the sheet with the session content and,
 * over its header, the docked bar. The bar is opaque and fades out as the
 * sheet rises, so the content is never faded itself. The tab bar is drawn
 * above the sheet by the tab layout.
 */
export function SessionSheet() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { progress, exitFrom, sheetHeaderHeight, present, sheetReady, isPresented } = useWorkoutPresentation();
  const setBannerHeight = useUiStore((s) => s.setBannerHeight);
  const setSessionOpen = useUiStore((s) => s.setSessionOpen);

  const tabBar = TAB_BAR_HEIGHT + insets.bottom;
  const geometry = useMemo(() => ({ screenHeight, topInset: insets.top, tabBarHeight: tabBar }), [screenHeight, insets.top, tabBar]);
  const height = sheetHeight(geometry);
  const travel = sheetTravel(geometry);
  const hidden = hiddenProgress(geometry);

  // Scratch values of the gesture in progress.
  const startProgress = useSharedValue(0);
  const dragOrigin = useSharedValue(0);
  const dragging = useSharedValue(false);

  // Whether the sheet is open, as React knows it: it changes when the sheet
  // arrives at an end, never on the way. A re-render in the middle of the
  // movement cost several frames at the moment the sheet is fastest.
  const [open, setOpen] = useState(false);
  useAnimatedReaction(
    () => arrivedAt(progress.get()),
    (at, was) => {
      if (at !== null && at !== was) scheduleOnRN(setOpen, at === 1);
    },
  );
  // Who receives touches changes half way, on the UI thread.
  const backdropProps = useAnimatedProps(() => ({ pointerEvents: contentTakesTouches(progress.get()) ? ('auto' as const) : ('none' as const) }));
  const contentProps = useAnimatedProps(() => ({ pointerEvents: contentTakesTouches(progress.get()) ? ('auto' as const) : ('none' as const) }));
  const dockedProps = useAnimatedProps(() => ({ pointerEvents: contentTakesTouches(progress.get()) ? ('none' as const) : ('auto' as const) }));

  // The zone the sheet is dragged by follows the measured header. It is part
  // of the gesture's configuration, hence React state; it changes once.
  const [zone, setZone] = useState(SESSION_BAR_HEIGHT);
  useAnimatedReaction(
    () => dragZoneHeight(sheetHeaderHeight.get()),
    (h, was) => {
      if (h !== was) scheduleOnRN(setZone, h);
    },
  );

  // While the sheet is open the tabs under it are covered: they must not be
  // reachable by VoiceOver, TalkBack or a test driver either.
  useEffect(() => {
    setSessionOpen(isPresented && open);
    return () => setSessionOpen(false);
  }, [isPresented, open, setSessionOpen]);

  // A sheet that docks (✕, drag, back) puts the numeric keyboard away: the
  // draft is committed and the list gets its end padding back, so the sheet
  // never reopens on a keyboard nobody asked for.
  useEffect(() => {
    if (!open) useLoggerUi.getState().blur();
  }, [open]);

  // Screens under the docked bar leave room for it at the end of their lists.
  useEffect(() => {
    setBannerHeight(isPresented ? SESSION_BAR_HEIGHT : 0);
    return () => setBannerHeight(0);
  }, [isPresented, setBannerHeight]);

  // The dim behind the sheet is the scrim token, faded in with the sheet.
  const backdropStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, progress.get())) }));
  // The sheet only moves. Docked, all but its top bar is behind the tab bar
  // and below the screen; the tab bar, drawn above it, slides away as it rises.
  // A discarded session also fades on its way down.
  const sheetStyle = useAnimatedStyle(() => {
    const from = exitFrom.get();
    return {
      transform: [{ translateY: sheetOffset(progress.get(), travel) }],
      opacity: from == null ? 1 : exitOpacity(progress.get(), from, hidden),
    };
  });
  // A session that leaves keeps the face it had: the docked label does not
  // come back over the header of a full sheet on its way down.
  const dockedStyle = useAnimatedStyle(() => ({ opacity: dockedOpacity(exitFrom.get() ?? progress.get()) }));

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-DRAG_SLOP, DRAG_SLOP])
        .failOffsetX([-SIDEWAYS_SLOP, SIDEWAYS_SLOP])
        // Only a touch that lands on the top zone can become a drag of the
        // sheet. Anywhere else the gesture does not even begin, so the list,
        // the set rows and the numeric keyboard keep their touches whole.
        .hitSlop({ top: 0, height: zone })
        .onStart((e) => {
          'worklet';
          // A session that is leaving cannot be caught.
          if (exitFrom.get() != null) return;
          // Taking the sheet while it moves takes it where it is. Not before
          // the drag is certain: a tap must not stop it half way.
          cancelAnimation(progress);
          startProgress.set(progress.get());
          // The slop already travelled does not count: no jump on take-off.
          dragOrigin.set(e.translationY);
          dragging.set(true);
        })
        .onUpdate((e) => {
          'worklet';
          if (!dragging.get()) return;
          progress.set(progressFromDrag(startProgress.get(), e.translationY - dragOrigin.get(), travel));
        })
        .onFinalize((e) => {
          'worklet';
          if (!dragging.get()) return;
          dragging.set(false);
          const target = releaseTarget(progress.get(), e.velocityY, travel);
          if ((target === 1) !== startProgress.get() >= 0.5) scheduleOnRN(haptics.light);
          if (reduced) progress.set(withTiming(target, { duration: SESSION_SHEET_REDUCED_MS, reduceMotion: ReduceMotion.Never }));
          else progress.set(withSpring(target, sessionSheetSpring(velocityInProgress(e.velocityY, travel))));
        }),
    [dragOrigin, dragging, exitFrom, progress, reduced, startProgress, travel, zone],
  );

  // No workout: nothing to show.
  if (!isPresented) return null;

  return (
    <View pointerEvents="box-none" style={styles.host}>
      <Animated.View animatedProps={backdropProps} style={[styles.backdrop, { backgroundColor: c.scrim }, backdropStyle]} />
      <GestureDetector gesture={pan}>
        <Animated.View
          testID={ids.session.sheet}
          accessibilityViewIsModal={open}
          // Laid out: a movement that was waiting for the sheet can start.
          onLayout={sheetReady}
          style={[styles.sheet, { top: insets.top, height, backgroundColor: c.bg, borderColor: c.line }, sheetStyle]}
        >
          <AppBackground />
          <Animated.View collapsable={false} animatedProps={contentProps} style={styles.fill}>
            <LoggerScreenContent />
          </Animated.View>
          {/* The docked bar is the tab bar's own surface (same colour, no veil
              over it): bar and tabs read as one piece, rounded and hairlined
              at the top by the sheet. */}
          <Animated.View collapsable={false} animatedProps={dockedProps} style={[styles.docked, { backgroundColor: tabBarSolidColor(c) }, dockedStyle]}>
            <DockedSessionBar onPress={present} />
          </Animated.View>
          <View pointerEvents="none" style={styles.grabberRow}>
            <View style={[styles.grabber, { backgroundColor: c.t4 }]} />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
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
