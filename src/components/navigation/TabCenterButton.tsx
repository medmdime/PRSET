import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';

import { TabIcon } from './tab-icons';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TabCenterButton({ focused, onPress, label }: { focused: boolean; onPress: () => void; label: string }) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPressIn={() => scale.set(withSpring(0.94, spring('ui')))}
      onPressOut={() => scale.set(withSpring(1, spring('ui')))}
      onPress={onPress}
      style={[
        styles.centerButton,
        { backgroundColor: c.primary, borderColor: focused ? c.nav : 'transparent', borderWidth: focused ? 2 : 0 },
        animated,
      ]}
    >
      <TabIcon name="workout" color={c.ink} size={28} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: -14 }],
  },
});
