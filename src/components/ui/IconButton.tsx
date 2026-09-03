import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESS_SCALE, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import {
  IconBackspace,
  IconCalculator,
  IconCalendar,
  IconCamera,
  IconChevronDown,
  IconChevronRight,
  IconChevronUp,
  IconCheck,
  IconCircle,
  IconClose,
  IconDragHandle,
  IconDumbbell,
  IconFlame,
  IconFolder,
  IconMinus,
  IconMoreHorizontal,
  IconPlus,
  IconRepeat,
  IconRuler,
  IconSearch,
  IconShare,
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
  | 'drag-handle';

const map: Record<IconName, React.ComponentType<{ size?: number; color?: string }>> = {
  close: IconClose,
  check: IconCheck,
  circle: IconCircle,
  'chevron-down': IconChevronDown,
  'chevron-up': IconChevronUp,
  'chevron-right': IconChevronRight,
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
};

export interface IconButtonProps {
  icon: IconName | React.ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  label: string;
  size?: 44 | 40 | 36;
  variant?: 'ghost' | 'veil';
  disabled?: boolean;
  style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({ icon, onPress, onPressIn, onPressOut, label, size = 44, variant = 'ghost', disabled, style }: IconButtonProps) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const bg = variant === 'veil' ? c.s1 : 'transparent';
  const borderColor = variant === 'ghost' ? c.line : 'transparent';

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
        { width: size, height: size, backgroundColor: bg, borderColor, borderWidth: variant === 'ghost' ? StyleSheet.hairlineWidth : 0, opacity: disabled ? 0.4 : 1, borderRadius: radius.pill },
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
