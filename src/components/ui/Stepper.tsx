import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { haptics } from '@/lib/haptics';

import { IconButton } from './IconButton';
import { Text, type TextVariant } from './Text';
import { nextValue } from './stepper-math';
import { subId } from '@/testing/ids';
import { space } from '@/theme/tokens';

export { nextValue };

export interface StepperProps {
  value: number;
  onChange: (n: number) => void;
  step: number;
  min?: number;
  max?: number;
  format?: (n: number) => string;
  accessibilityLabel?: string;
  /** Central value type scale (spec 01 §frequency needs numXl). Default `num`. */
  valueVariant?: TextVariant;
  /** The buttons get `<testID>-minus` and `<testID>-plus`. */
  testID?: string;
}

export function Stepper({ value, onChange, step, min, max, format, accessibilityLabel, valueVariant = 'num', testID }: StepperProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { t } = useTranslation();
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const stepRef = useRef(step);
  const minRef = useRef(min);
  const maxRef = useRef(max);

  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
    stepRef.current = step;
    minRef.current = min;
    maxRef.current = max;
  }, [value, onChange, step, min, max]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (interval.current) clearInterval(interval.current);
    },
    [],
  );

  const tick = useCallback((dir: 1 | -1) => {
    const next = nextValue(valueRef.current, dir * stepRef.current, minRef.current, maxRef.current);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChangeRef.current(next);
      haptics.selection();
    }
  }, []);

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

  const visibleValue = format ? format(value) : String(value);
  return (
    <View style={styles.row} accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel ?? visibleValue}>
      <IconButton
        testID={subId(testID, 'minus')}
        icon="minus"
        label={t('common.decrease')}
        size={44}
        variant="veil"
        onPress={() => tick(-1)}
        onPressIn={() => startRepeat(-1)}
        onPressOut={stopRepeat}
      />
      <Text variant={valueVariant} style={styles.value}>
        {visibleValue}
      </Text>
      <IconButton
        testID={subId(testID, 'plus')}
        icon="plus"
        label={t('common.increase')}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  value: { minWidth: 48, textAlign: 'center' },
});
