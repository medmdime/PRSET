import React, { useEffect } from 'react';
import { type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

export interface SkeletonProps {
  width?: number | string;
  height: number;
  radius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width, height, radius = 8, style }: SkeletonProps) {
  const { c } = useTheme();
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    opacity.set(withRepeat(withTiming(1, { duration: 900 }), -1, true));
  }, [opacity]);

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
