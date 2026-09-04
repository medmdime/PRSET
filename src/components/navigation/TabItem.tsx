import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spring } from '@/theme/motion';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { TabIcon, type TabIconName } from './tab-icons';
import { Text } from '../ui/Text';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TabItem({
  label,
  iconName,
  focused,
  onPress,
}: {
  label: string;
  iconName: TabIconName;
  focused: boolean;
  onPress: () => void;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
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
      // G-067: the Pressable covers icon + label (min 44 pt) with hitSlop
      // down to the safe-area edge so label-area taps never miss.
      hitSlop={{ top: 8, bottom: insets.bottom + 12, left: 10, right: 10 }}
      style={[styles.item, animated]}
    >
      <TabIcon name={iconName} color={focused ? c.nav : c.t3} size={24} strokeWidth={1.9} />
      <Text variant="tabLabel" tone={focused ? 'nav' : 't3'} style={styles.label}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxs, minWidth: 44, minHeight: 44 },
  label: { textAlign: 'center' },
});
