import React, { useEffect } from 'react';
import { type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { EASE_IN_OUT, duration } from '@/theme/motion';

export interface SkeletonProps {
  width?: number | string;
  height: number;
  radius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width, height, radius = 8, style }: SkeletonProps) {
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(0.8);
      return;
    }
    opacity.set(withRepeat(withTiming(1, { duration: duration.slow, easing: EASE_IN_OUT }), -1, true));
  }, [opacity, reduceMotion]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      style={[
        { width: width as unknown as number, height, borderRadius: radius, backgroundColor: c.s1 },
        animated,
        style,
      ]}
    />
  );
}
