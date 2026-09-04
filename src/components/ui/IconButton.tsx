import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { HEADER_GLASS_IOS_MAJOR, IOS_MAJOR } from '@/components/navigation/native-header';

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
   * `header`: for `headerLeft`/`headerRight`. On iOS ≥ 26 the native header
   * already draws a liquid-glass bubble around the button, so this renders
   * the icon only (no background, no border); below iOS 26 it keeps the
   * circle. Always a 36 pt box.
   */
  variant?: 'ghost' | 'veil' | 'header';
  disabled?: boolean;
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({ icon, onPress, onPressIn, onPressOut, label, size = 44, variant = 'ghost', disabled, style }: IconButtonProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  // I-009: on iOS 26+ the native glass bubble is the only chrome around
  // header buttons; the custom circle would be a double bubble.
  const glass = variant === 'header' && Platform.OS === 'ios' && IOS_MAJOR >= HEADER_GLASS_IOS_MAJOR;
  const boxSize = variant === 'header' ? 36 : size;
  const bg = !glass && variant === 'veil' ? c.s1 : 'transparent';
  const bordered = !glass && (variant === 'ghost' || variant === 'header');
  const borderColor = variant === 'ghost' || variant === 'header' ? c.line : 'transparent';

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
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => {
        scale.set(withSpring(PRESS_SCALE, spring('ui')));
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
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
      {renderIcon()}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
