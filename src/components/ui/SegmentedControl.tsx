import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Text } from './Text';

export interface SegmentedControlProps {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}

export function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  const { c } = useTheme();
  const [widths, setWidths] = useState<Record<string, number>>({});
  const translateX = useSharedValue(0);
  const thumbWidth = useSharedValue(0);

  const onContainerLayout = useCallback((_e: LayoutChangeEvent) => {}, []);

  const onOptionLayout = useCallback(
    (key: string, e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      setWidths((prev) => (prev[key] === w ? prev : { ...prev, [key]: w }));
    },
    [],
  );

  // Compute thumb position whenever value or widths change
  const selectedIndex = options.findIndex((o) => o.key === value);
  let offset = 0;
  for (let i = 0; i < selectedIndex; i++) offset += widths[options[i]!.key] ?? 0;
  // Add gaps: space.xs between items
  offset += selectedIndex * space.xs;
  const selectedWidth = widths[value] ?? 0;

  React.useEffect(() => {
    translateX.set(withSpring(offset, spring('ui')));
    thumbWidth.set(withSpring(selectedWidth, spring('ui')));
  }, [offset, selectedWidth, translateX, thumbWidth]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
    width: thumbWidth.get(),
  }));

  return (
    <View
      onLayout={onContainerLayout}
      accessibilityRole="tablist"
      style={[styles.track, { backgroundColor: c.s1, borderRadius: radius.pill, padding: 4, height: 36 }]}
    >
      {selectedWidth > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            thumbStyle,
            { backgroundColor: c.s2, borderColor: c.edge, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.pill, opacity: 0.3 },
          ]}
        />
      ) : null}
      {options.map((opt) => (
        <Pressable
          key={opt.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: opt.key === value }}
          accessibilityLabel={opt.label}
          onLayout={(e) => onOptionLayout(opt.key, e)}
          onPress={() => onChange(opt.key)}
          style={[styles.option, selectedIndex === options.findIndex((o) => o.key === opt.key) ? styles.selectedOption : null]}
        >
          <Text variant="caption" tone={opt.key === value ? 't1' : 't2'} style={styles.label}>
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', alignItems: 'center', gap: 4, position: 'relative' },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4 },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: 44, height: 28, borderRadius: 999, zIndex: 1 },
  selectedOption: {},
  label: { textAlign: 'center' },
});
