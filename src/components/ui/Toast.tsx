import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useToastStore } from '@/store/toast';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Card } from './Card';
import { Text } from './Text';

export function ToastHost() {
  const current = useToastStore((s) => s.current);
  const dismiss = useToastStore((s) => s.dismiss);
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const translateY = useSharedValue(80);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (current) {
      translateY.set(withSpring(0, spring('ui')));
      opacity.set(withSpring(1, spring('ui')));
    } else {
      translateY.set(withSpring(80, spring('ui')));
      opacity.set(withSpring(0, spring('ui')));
    }
  }, [current, opacity, translateY]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: opacity.get(),
  }));

  if (!current) return null;

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.container, { paddingBottom: insets.bottom + 88 }]} accessibilityLiveRegion="polite">
      <Animated.View style={[animated, styles.cardWrap]}>
        <Card level={2} style={[styles.card, { borderColor: c.line }]}>
          <Text variant="bodySm" style={styles.message}>
            {current.message}
          </Text>
          {current.action ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={current.action.label}
              hitSlop={8}
              onPress={() => {
                current.action?.onPress();
                dismiss();
              }}
              style={styles.action}
            >
              <Text variant="bodySm" tone="nav">
                {current.action.label}
              </Text>
            </Pressable>
          ) : null}
        </Card>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'flex-end', alignItems: 'center' },
  cardWrap: { width: '90%', maxWidth: 420 },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.lg, borderRadius: radius.lg },
  message: { flex: 1, flexShrink: 1 },
  action: { marginLeft: space.lg, paddingVertical: 4, paddingHorizontal: 8 },
});
