import React, { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { haptics } from '@/lib/haptics';

import { IconButton } from './IconButton';
import { Text } from './Text';

export interface StepperProps {
  value: number;
  onChange: (n: number) => void;
  step: number;
  min?: number;
  max?: number;
  format?: (n: number) => string;
}

export function Stepper({ value, onChange, step, min, max, format }: StepperProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);

  const clamp = useCallback(
    (v: number) => {
      let c = v;
      if (min != null) c = Math.max(min, c);
      if (max != null) c = Math.min(max, c);
      return c;
    },
    [min, max],
  );

  const tick = useCallback(
    (dir: 1 | -1) => {
      const next = clamp(value + dir * step);
      if (next !== value) {
        onChange(next);
        haptics.selection();
      }
    },
    [clamp, onChange, step, value],
  );

  const startRepeat = useCallback(
    (dir: 1 | -1) => {
      timer.current = setTimeout(() => {
        interval.current = setInterval(() => tick(dir), 120);
      }, 400);
    },
    [tick],
  );

  const stopRepeat = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    if (interval.current) clearInterval(interval.current);
  }, []);

  return (
    <View style={styles.row} accessibilityRole="adjustable" accessibilityLabel={format ? format(value) : String(value)}>
      <IconButton
        icon="minus"
        label="Diminuer"
        size={44}
        variant="veil"
        onPress={() => tick(-1)}
        onPressIn={() => startRepeat(-1)}
        onPressOut={stopRepeat}
      />
      <Text variant="num" style={styles.value}>
        {format ? format(value) : String(value)}
      </Text>
      <IconButton
        icon="plus"
        label="Augmenter"
        size={44}
        variant="veil"
        onPress={() => tick(1)}
        onPressIn={() => startRepeat(1)}
        onPressOut={stopRepeat}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  value: { minWidth: 48, textAlign: 'center' },
});
