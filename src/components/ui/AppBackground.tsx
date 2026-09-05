// App-wide background (J-001): one full-screen wash behind the whole app,
// « c'est le background de l'application par défaut, tout le reste est
// visible par-dessus ». Mounted ONCE in the root layout inside
// `ThemeProvider`, as the first child under `GestureHandlerRootView`, before
// the navigators; every navigator surface and `Screen` variant is
// transparent so this image shows through on every page (tabs, pushed
// screens, onboarding, modals). Modal routes that present on their own
// (`exercise/[id]`, `exercise/pick`, `logger/summary`, `routine/import`)
// and the `WorkoutOverlay` full state render `<AppBackground />` as their
// first child so they look identical. The celebration keeps its black
// ground (T-111) and never mounts this.
//
// Images: `assets/backgrounds/app-{dark,light}.jpg` (786 × 1704
// full-screen wash, grain-dithered, `scripts/backgrounds/generate.py`).
// One texture, one slow drift on the UI thread — no live blur. Static
// under Reduce Motion.

import { Image } from 'expo-image';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import appDark from '@/assets/backgrounds/app-dark.jpg';
import appLight from '@/assets/backgrounds/app-light.jpg';
import { useTheme } from '@/theme/ThemeProvider';
import { EASE_IN_OUT } from '@/theme/motion';

/** One drift loop (there and back), board pace: very slow. */
const DRIFT_MS = 45000;
/** K-003: the image is always over-scaled so the ±DRIFT_SHIFT translation never uncovers an edge (393 × 0.06 ≈ 24 pt > 10). */
const DRIFT_BASE_SCALE = 1.06;
const DRIFT_SCALE = 1.1;
const DRIFT_SHIFT = 10;

export function AppBackground() {
  const { scheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(0);
      return;
    }
    progress.set(withRepeat(withTiming(1, { duration: DRIFT_MS, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System }), -1, true));
  }, [progress, reduceMotion]);

  const drift = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      transform: [
        { translateX: -DRIFT_SHIFT + 2 * DRIFT_SHIFT * p },
        { translateY: DRIFT_SHIFT * (0.5 - p) },
        { scale: DRIFT_BASE_SCALE + (DRIFT_SCALE - DRIFT_BASE_SCALE) * p },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, drift]}>
      <Image source={scheme === 'light' ? appLight : appDark} contentFit="cover" cachePolicy="memory" style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}
