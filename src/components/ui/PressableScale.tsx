import React from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESS_SCALE, spring } from '@/theme/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = PressableProps;

/**
 * Pressable with pointer-down scale feedback (spec 11.7 "Réponse instantanée"):
 * scales to PRESS_SCALE on press-in with `spring('ui')`, back on release.
 * Skips the scale when reduce motion is on. `accessibilityRole="button"`
 * by default; pass an explicit role to override.
 */
export function PressableScale({ accessibilityRole = 'button', onPressIn, onPressOut, style, children, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      onPressIn={(e) => {
        // Reanimated 4: use .set()/.get() on shared values (React-Compiler friendly, see CONVENTIONS)
        if (!reduceMotion) scale.set(withSpring(PRESS_SCALE, spring('ui')));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduceMotion) scale.set(withSpring(1, spring('ui')));
        onPressOut?.(e);
      }}
      style={[animated, style]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
