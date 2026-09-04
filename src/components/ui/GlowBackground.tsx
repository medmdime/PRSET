// Lava nappe (H-006 → I-014): the board's glowing background as two generated
// images (dark / light, `scripts/backgrounds/generate.py`) with the fade to
// the page ground baked in, so the nappe dissolves into `c.bg` with no edge on
// any device. One texture, one slow drift on the UI thread — no live Skia
// blur. Static under Reduce Motion.

import { Image } from 'expo-image';
import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import glowDark from '@/assets/backgrounds/glow-dark.jpg';
import glowLight from '@/assets/backgrounds/glow-light.jpg';
import { useTheme } from '@/theme/ThemeProvider';
import { EASE_IN_OUT } from '@/theme/motion';

/** Source images are the board's 393 × 560 top region at 2×. */
const IMAGE_ASPECT = 1120 / 786;
/** One drift loop (there and back), board pace: very slow. */
const DRIFT_MS = 45000;
const DRIFT_SCALE = 1.06;
const DRIFT_SHIFT = 10;

/** `style` lets a scroll screen anchor the nappe above its content (see Screen). */
export function GlowBackground({ style }: { style?: StyleProp<ViewStyle> } = {}) {
  const { scheme } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const height = Math.round(width * IMAGE_ASPECT);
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
        { scale: 1 + (DRIFT_SCALE - 1) * p },
      ],
    };
  });

  return (
    <View pointerEvents="none" aria-hidden style={[styles.host, { height }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, drift]}>
        <Image source={scheme === 'light' ? glowLight : glowDark} contentFit="cover" cachePolicy="memory" style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
});
