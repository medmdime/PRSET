// PRSET — smooth theme transition (ticket T-111, spec 11.2).
//
// Mounted in `src/app/_layout.tsx` above the stack. On scheme change it paints
// one absolute full-screen view in the PREVIOUS `bg` colour at opacity 1 that
// fades to 0 over 250 ms (`withTiming` is allowed here: an opacity fade, not a
// touch interaction — see docs/STACK.md §3). `pointerEvents="none"` throughout.
// Skipped entirely when Reduce Motion is on: the switch is then instant.

import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from './ThemeProvider';
import { EASE_OUT, duration } from './motion';

const FADE_MS = duration.base;

export function ThemeFade() {
  const { scheme, c, a11y } = useTheme();
  const opacity = useSharedValue(0);
  const [overlay, setOverlay] = useState<string | null>(null);
  const lastBg = useRef(c.bg);
  const first = useRef(true);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (first.current) {
      first.current = false;
      lastBg.current = c.bg;
      return;
    }
    const previous = lastBg.current;
    lastBg.current = c.bg;
    if (a11y.reduceMotion || previous === c.bg) return;
    setOverlay(previous);
    opacity.set(1);
    opacity.set(withTiming(0, { duration: FADE_MS, easing: EASE_OUT }));
    const t = setTimeout(() => setOverlay(null), FADE_MS + 100);
    return () => clearTimeout(t);
    // Re-run on scheme flips only; `c.bg` follows the scheme.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheme]);

  if (overlay == null) return null;
  return <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: overlay }, animated]} />;
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 },
});
