import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leading?: React.ReactNode;
  size?: 'md' | 'sm';
  disabled?: boolean;
  /** Half the horizontal padding — for dense rows such as the seven weekday chips (H-024). */
  compact?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export function Chip({ label, selected, onPress, leading, size = 'md', disabled, compact, style, testID }: ChipProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const height = size === 'sm' ? 28 : 32;

  return (
    <Animated.View style={[animated, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ selected: !!selected, disabled: !!disabled }}
        accessibilityLabel={label}
        disabled={disabled}
        hitSlop={8}
        onPressIn={() => {
          scale.set(withSpring(PRESS_SCALE, spring('ui')));
          if (selected !== undefined) haptics.selection();
        }}
        onPressOut={() => scale.set(withSpring(1, spring('ui')))}
        onPress={onPress}
        style={[
          styles.base,
          {
            height,
            backgroundColor: selected ? c.primary : c.s2,
            borderColor: c.line,
            paddingHorizontal: compact ? space.sm : space.lg,
            borderRadius: radius.pill,
            opacity: disabled ? 0.4 : 1,
          },
        ]}
      >
        {leading}
        <Text variant={size === 'sm' ? 'caption' : 'bodySm'} tone={selected ? 'ink' : 't1'}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s6, borderWidth: StyleSheet.hairlineWidth, minWidth: 44 },
});
