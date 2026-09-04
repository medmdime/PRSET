import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import {radius, space} from '@/theme/tokens';
import { haptics } from '@/lib/haptics';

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
  /** When true, an ActivityIndicator replaces `leading`, the button is disabled, the title stays visible. */
  loading?: boolean;
  /** Raw text colour override (a token, e.g. for dark-ground surfaces). Defaults to the variant tone. */
  textColor?: string;
}

const HEIGHTS: Record<ButtonSize, number> = { lg: 56, md: 48, sm: 36 };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Primary = white on black (dark) / black on white (light). Secondary = veil
 * with inset hairline. Ghost = hairline edge. Destructive = ghost with fail
 * tone. Success = the green "Terminer" of the logger.
 */
export function Button({ title, onPress, variant = 'primary', size = 'md',   disabled, haptic = 'light', style, accessibilityLabel, testID, leading, loading, textColor }: ButtonProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const bg = variant === 'primary' ? c.primary : variant === 'secondary' ? c.s1 : variant === 'success' ? c.success : 'transparent';
  const border = variant === 'ghost' ? c.edge : variant === 'destructive' ? c.fail : variant === 'secondary' ? c.line : 'transparent';
  const tone = variant === 'primary' ? 'ink' : variant === 'destructive' ? 'fail' : variant === 'success' ? 'ink' : 't1';
  const spinnerColor = textColor ?? c[tone as keyof typeof c];
  const isDisabled = disabled || loading;
  const height = HEIGHTS[size];
  const borderRadius = variant === 'ghost' || variant === 'destructive' ? radius.ghost : size === 'sm' ? radius.control : radius.cta;
  const textVariant = size === 'lg' ? 'cta' : size === 'sm' ? 'button' : 'headline';

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!isDisabled }}
      testID={testID}
      disabled={isDisabled}
      onPressIn={() => {
        // Reanimated 4: use .set()/.get() on shared values (React-Compiler friendly, see CONVENTIONS)
        scale.set(withSpring(PRESS_SCALE, spring('ui')));
        if (haptic === 'light') haptics.light();
        else if (haptic === 'medium') haptics.medium();
        else if (haptic === 'rigid') haptics.rigid();
      }}
      onPressOut={() => {
        scale.set(withSpring(1, spring('ui')));
      }}
      onPress={onPress}
      style={[
        styles.base,
        { height, backgroundColor: bg, borderColor: border, borderWidth: border === 'transparent' ? 0 : StyleSheet.hairlineWidth, opacity: isDisabled ? 0.4 : 1, borderRadius },
        animated,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={spinnerColor} /> : leading}
      <Text variant={textVariant} tone={tone} style={textColor ? { color: textColor } : null}>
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
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
});
