import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/store/toast';
import { spring } from '@/theme/motion';

import { Card } from './Card';
import { Text } from './Text';
import { ids } from '@/testing/ids';
import { space, screenMargin } from '@/theme/tokens';

export function ToastHost() {
  const current = useToastStore((s) => s.current);
  const dismiss = useToastStore((s) => s.dismiss);
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(24);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (current) {
      translateY.set(withSpring(0, spring('ui')));
      opacity.set(withSpring(1, spring('ui')));
    } else {
      translateY.set(withSpring(24, spring('ui')));
      opacity.set(withSpring(0, spring('ui')));
    }
  }, [current, translateY, opacity]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: opacity.get(),
  }));

  if (!current) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.host, { bottom: insets.bottom + 88 }, animated]}
      accessibilityLiveRegion="polite"
    >
      <Card level={2} style={styles.card}>
        <Text variant="bodySm" style={styles.message}>
          {current.message}
        </Text>
        {current.action ? (
          <Pressable
            testID={ids.toast.action}
            accessibilityRole="button"
            accessibilityLabel={current.action.label}
            hitSlop={8}
            onPress={() => {
              current.action?.onPress();
              dismiss();
            }}
            style={styles.action}
          >
            <Text variant="button" tone="t1">
              {current.action.label}
            </Text>
          </Pressable>
        ) : null}
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: screenMargin, right: screenMargin, alignItems: 'center', zIndex: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, maxWidth: 480, borderRadius: 14 },
  message: { flex: 1 },
  action: { paddingHorizontal: space.sm, paddingVertical: space.sm, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
