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

/** One tab of the bar: icon over label, `nav` when it is the current tab. */
export function TabItem({
  label,
  iconName,
  focused,
  onPress,
  testID,
}: {
  label: string;
  iconName: TabIconName;
  focused: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPressIn={() => scale.set(withSpring(0.94, spring('ui')))}
      onPressOut={() => scale.set(withSpring(1, spring('ui')))}
      onPress={onPress}
      // The touch target covers icon and label (44 pt at least) and runs down
      // to the edge of the screen, so a tap on the label never misses.
      hitSlop={{ top: 8, bottom: insets.bottom + 12, left: 10, right: 10 }}
      style={[styles.item, animated]}
    >
      <TabIcon name={iconName} color={focused ? c.nav : c.t3} size={24} strokeWidth={1.9} />
      <Text variant="tabLabel" tone={focused ? 'nav' : 't3'} style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxs, minWidth: 44, minHeight: 44 },
  label: { textAlign: 'center' },
});
