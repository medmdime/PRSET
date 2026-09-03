import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring } from '@/theme/motion';
import {SHADOW, radius, space} from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Text } from '../ui/Text';
import { IconPlus } from '../ui/icons';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TabCenterButton({ focused, onPress, label }: { focused: boolean; onPress: () => void; label: string }) {
  const { c, scheme } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View style={styles.column}>
      <AnimatedPressable
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        onPressIn={() => scale.set(withSpring(0.94, spring('ui')))}
        onPressOut={() => scale.set(withSpring(1, spring('ui')))}
        onPress={onPress}
        style={[
          styles.disc,
          { backgroundColor: c.primary },
          scheme === 'dark'
            ? {
                shadowColor: SHADOW,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.5,
                shadowRadius: 12,
                elevation: 8,
              }
            : null,
          animated,
        ]}
      >
        <IconPlus size={26} color={c.ink} strokeWidth={2.4} />
      </AnimatedPressable>
      <Text variant="tabLabel" tone={focused ? 'nav' : 't1'} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: -21,
    gap: space.xs,
    minWidth: 44,
  },
  disc: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
});
