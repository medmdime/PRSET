import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, type LayoutChangeEvent, type ViewStyle, View } from 'react-native';
import {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Minimal shape of victory-native's `chartPressState` we rely on. */
export interface PressCursorState {
  isActive: SharedValue<boolean>;
  matchedIndex: SharedValue<number>;
  x: { position: SharedValue<number> };
  y: Record<string, { position: SharedValue<number> }>;
}

export interface TooltipState<T> {
  /** Plot area in canvas pixels, filled by `onChartBoundsChange`. */
  bounds: SharedValue<{ left: number; right: number; top: number; bottom: number }>;
  /** Point currently under the cursor, or null when released. */
  active: T | null;
  /** Absolute-positioning style for the tooltip overlay (already clamped). */
  style: AnimatedStyle<ViewStyle>;
  onTooltipLayout: (e: LayoutChangeEvent) => void;
}

/**
 * Bridges victory-native's `chartPressState` to an RN overlay: the animated
 * position runs on the UI thread (1:1 with the finger, spec 11.9), while the
 * pressed point's content is copied to React state when the finger moves.
 * Pass `yPosition` (a shared value) to anchor at a series other than `y.v`
 * (e.g. dimmed bars in the BarChart).
 */
export function useChartTooltip<T>(state: PressCursorState, data: T[], yPosition?: SharedValue<number>): TooltipState<T> {
  const bounds = useSharedValue({ left: 0, right: 0, top: 0, bottom: 0 });
  const tooltipW = useSharedValue(140);
  const tooltipH = useSharedValue(44);
  const [active, setActive] = useState<T | null>(null);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const applyPress = useCallback((idx: number) => {
    const d = dataRef.current;
    setActive(idx >= 0 && idx < d.length ? (d[idx] ?? null) : null);
  }, []);

  useAnimatedReaction(
    () => ({ active: state.isActive.get(), idx: state.matchedIndex.get() }),
    (cur) => {
      runOnJS(applyPress)(cur.active ? cur.idx : -1);
    },
  );

  const style = useAnimatedStyle(() => {
    const b = bounds.get();
    const w = tooltipW.get();
    const h = tooltipH.get();
    const y = yPosition?.get() ?? state.y.v.position.get();
    const left = Math.max(b.left, Math.min(state.x.position.get() - w / 2, b.right - w));
    const top = Math.max(b.top, Math.min(y - h - 10, b.bottom - h));
    return { transform: [{ translateX: left }, { translateY: top }] };
  });

  const onTooltipLayout = useCallback(
    (e: LayoutChangeEvent) => {
      tooltipW.set(e.nativeEvent.layout.width);
      tooltipH.set(e.nativeEvent.layout.height);
    },
    [tooltipW, tooltipH],
  );

  return { bounds, active, style, onTooltipLayout };
}

/** Small themed surface with an arrow pointing down to the anchored data point (spec 11.9). */
export function Tooltip({ children, action }: { children: React.ReactNode; action?: { label: string; onPress: () => void } }) {
  const { c } = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Card level={2} padded={false} style={styles.card}>
        {children}
        {action ? (
          <Pressable accessibilityRole="link" accessibilityLabel={action.label} hitSlop={12} onPress={action.onPress} style={styles.link}>
            <Text variant="caption" style={styles.linkLabel}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </Card>
      <View style={[styles.arrow, { borderTopColor: c.s2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  card: { borderRadius: radius.row, paddingHorizontal: space.s10, paddingVertical: space.s6 },
  link: { marginTop: space.xxs, paddingVertical: 4 },
  linkLabel: { textDecorationLine: 'underline' },
  arrow: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});