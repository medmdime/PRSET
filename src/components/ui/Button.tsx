import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, touch } from '@/theme/tokens';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'success';
export type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** haptic on press-down (spec 11.8: feedback at pointer-down, never at release) */
  haptic?: 'light' | 'medium' | 'rigid' | 'none';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
  leading?: React.ReactNode;
}

const HEIGHTS: Record<ButtonSize, number> = { lg: 56, md: touch.min, sm: 36 };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Primary = white on black (dark) / black on white (light). Secondary = veil.
 * Ghost = hairline edge. Destructive = ghost with fail tone. Success = the
 * green "Terminer" of the logger.
 */
export function Button({ title, onPress, variant = 'primary', size = 'md', disabled, haptic = 'light', style, accessibilityLabel, testID, leading }: ButtonProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const bg = variant === 'primary' ? c.primary : variant === 'secondary' ? c.s1 : variant === 'success' ? c.success : 'transparent';
  const border = variant === 'ghost' ? c.edge : variant === 'destructive' ? c.fail : 'transparent';
  const tone = variant === 'primary' ? 'ink' : variant === 'destructive' ? 'fail' : variant === 'success' ? 'ink' : 't1';
  const height = HEIGHTS[size];

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      disabled={disabled}
      onPressIn={() => {
        // Reanimated 4: use .set()/.get() on shared values (React-Compiler friendly, see CONVENTIONS)
        scale.set(withSpring(PRESS_SCALE, spring('ui', { duration: 100 })));
        if (haptic !== 'none') {
          void Haptics.impactAsync(haptic === 'light' ? Haptics.ImpactFeedbackStyle.Light : haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Rigid);
        }
      }}
      onPressOut={() => {
        scale.set(withSpring(1, spring('ui')));
      }}
      onPress={onPress}
      style={[
        styles.base,
        { height, backgroundColor: bg, borderColor: border, borderWidth: border === 'transparent' ? 0 : StyleSheet.hairlineWidth * 2, opacity: disabled ? 0.4 : 1, borderRadius: size === 'sm' ? radius.md : radius.lg },
        animated,
        style,
      ]}
    >
      {leading}
      <Text variant={size === 'sm' ? 'caption' : 'headline'} tone={tone}>
        {title}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
});
