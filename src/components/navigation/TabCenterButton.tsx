import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring } from '@/theme/motion';
import { radius, shadows, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Text } from '../ui/Text';
import { IconPlus } from '../ui/icons';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Diameter of the centre disc. */
const DISC = 56;
/** How far the disc is pulled up from the row of tabs. */
const PULL_UP = 21;

/**
 * How far the disc rises above the top edge of the bar: it is pulled up by
 * `PULL_UP` from a row that starts `space.sm` below that edge.
 */
export const TAB_DISC_RISE = PULL_UP - space.sm;

/** The Séance tab: a primary disc that stands out of the bar, with its label under it. */
export function TabCenterButton({ focused, onPress, label, testID }: { focused: boolean; onPress: () => void; label: string; testID?: string }) {
  const { c, scheme } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View style={styles.column}>
      <AnimatedPressable
        testID={testID}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        onPressIn={() => scale.set(withSpring(0.94, spring('ui')))}
        onPressOut={() => scale.set(withSpring(1, spring('ui')))}
        onPress={onPress}
        style={[styles.disc, { backgroundColor: c.primary }, scheme === 'dark' ? { boxShadow: shadows.tabDisc } : null, animated]}
      >
        <IconPlus size={26} color={c.ink} strokeWidth={2.4} />
      </AnimatedPressable>
      <Text variant="tabLabel" tone={focused ? 'nav' : 't3'} style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', justifyContent: 'flex-start', marginTop: -PULL_UP, gap: space.xs, minWidth: 44 },
  disc: { width: DISC, height: DISC, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
});
