import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';

import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { SafeGlassView, hasLiquidGlass } from './SafeGlassView';

import {
  IconArrowDown,
  IconArrowUp,
  IconBackspace,
  IconBell,
  IconCalculator,
  IconCalendar,
  IconCamera,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconCircle,
  IconClose,
  IconDragHandle,
  IconDumbbell,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconFlame,
  IconFolder,
  IconHeart,
  IconInfo,
  IconLock,
  IconMinus,
  IconMoreHorizontal,
  IconPhone,
  IconPlay,
  IconPlus,
  IconRepeat,
  IconRuler,
  IconSearch,
  IconSettings,
  IconShare,
  IconStar,
  IconTimer,
  IconTrash,
  IconTrophy,
} from './icons';

export type IconName =
  | 'close'
  | 'check'
  | 'circle'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-right'
  | 'chevron-left'
  | 'plus'
  | 'minus'
  | 'more-horizontal'
  | 'trash'
  | 'search'
  | 'backspace'
  | 'timer'
  | 'flame'
  | 'dumbbell'
  | 'repeat'
  | 'calculator'
  | 'camera'
  | 'share'
  | 'folder'
  | 'calendar'
  | 'ruler'
  | 'trophy'
  | 'drag-handle'
  | 'bell'
  | 'settings'
  | 'eye'
  | 'eye-off'
  | 'play'
  | 'external-link'
  | 'info'
  | 'star'
  | 'phone'
  | 'file-text'
  | 'heart'
  | 'lock'
  | 'arrow-up'
  | 'arrow-down';

const map: Record<IconName, React.ComponentType<{ size?: number; color?: string }>> = {
  close: IconClose,
  check: IconCheck,
  circle: IconCircle,
  'chevron-down': IconChevronDown,
  'chevron-up': IconChevronUp,
  'chevron-right': IconChevronRight,
  'chevron-left': IconChevronLeft,
  plus: IconPlus,
  minus: IconMinus,
  'more-horizontal': IconMoreHorizontal,
  trash: IconTrash,
  search: IconSearch,
  backspace: IconBackspace,
  timer: IconTimer,
  flame: IconFlame,
  dumbbell: IconDumbbell,
  repeat: IconRepeat,
  calculator: IconCalculator,
  camera: IconCamera,
  share: IconShare,
  folder: IconFolder,
  calendar: IconCalendar,
  ruler: IconRuler,
  trophy: IconTrophy,
  'drag-handle': IconDragHandle,
  bell: IconBell,
  settings: IconSettings,
  eye: IconEye,
  'eye-off': IconEyeOff,
  play: IconPlay,
  'external-link': IconExternalLink,
  info: IconInfo,
  star: IconStar,
  phone: IconPhone,
  'file-text': IconFileText,
  heart: IconHeart,
  lock: IconLock,
  'arrow-up': IconArrowUp,
  'arrow-down': IconArrowDown,
};

export interface IconButtonProps {
  icon: IconName | React.ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  label: string;
  size?: 44 | 40 | 36;
  /**
   * `header`: the icon button of a native header on Android, drawn by
   * `headerActions` (`@/components/navigation/header-actions`) — screens
   * declare a header action, they never mount this variant themselves. iOS
   * uses the system's bar button items instead. Always icon-only (no
   * background, no border), always a 36 pt box.
   *
   * `glass`: a floating control outside the native header (onboarding back).
   * On iOS 26+ the glyph sits in a real Liquid Glass bubble
   * (`expo-glass-effect`, interactive); everywhere else it falls back to the
   * `ghost` hairline circle.
   */
  variant?: 'ghost' | 'veil' | 'header' | 'glass';
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({ icon, onPress, onPressIn, onPressOut, label, size = 44, variant = 'ghost', disabled, style, testID }: IconButtonProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  // J-007: the header variant is always a borderless glyph (no border, no
  // background).
  const boxSize = variant === 'header' ? 36 : size;
  const glass = variant === 'glass' && hasLiquidGlass;
  const bg = variant === 'veil' ? c.s1 : 'transparent';
  // `glass` without Liquid Glass (iOS < 26, Android) degrades to the ghost circle.
  const bordered = variant === 'ghost' || (variant === 'glass' && !glass);
  const borderColor = bordered ? c.line : 'transparent';

  const renderIcon = () => {
    if (typeof icon === 'string') {
      const Comp = map[icon as IconName];
      if (Comp) return <Comp size={20} color={c.t1} />;
      return null;
    }
    return icon as React.ReactNode;
  };

  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => {
        scale.set(withSpring(PRESS_SCALE, spring('ui')));
        haptics.light();
        onPressIn?.();
      }}
      onPressOut={() => {
        scale.set(withSpring(1, spring('ui')));
        onPressOut?.();
      }}
      onPress={onPress}
      style={[
        styles.base,
        { width: boxSize, height: boxSize, backgroundColor: bg, borderColor, borderWidth: bordered ? StyleSheet.hairlineWidth : 0, opacity: disabled ? 0.4 : 1, borderRadius: radius.pill },
        animated,
        style,
      ]}
    >
      {glass ? (
        <SafeGlassView glassEffectStyle="regular" isInteractive style={[styles.base, styles.glass, { borderRadius: radius.pill }]}>
          {renderIcon()}
        </SafeGlassView>
      ) : (
        renderIcon()
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  glass: { width: '100%', height: '100%', overflow: 'hidden' },
});
