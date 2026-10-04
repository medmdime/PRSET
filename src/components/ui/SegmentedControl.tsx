import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { subId } from '@/testing/ids';
import { radius, space, withAlpha } from '@/theme/tokens';

import { Text } from './Text';

export interface SegmentedControlProps {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  /** Each option gets `<testID>-<key>`. */
  testID?: string;
}

export function SegmentedControl({ options, value, onChange, testID }: SegmentedControlProps) {
  const { c } = useTheme();
  const [widths, setWidths] = useState<Record<string, number>>({});
  const translateX = useSharedValue(0);
  const thumbWidth = useSharedValue(0);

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
      accessibilityRole="tablist"
      style={[styles.track, { backgroundColor: c.s2, borderRadius: radius.pill, padding: space.xs, height: 36 }]}
    >
      {selectedWidth > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            thumbStyle,
            { backgroundColor: c.s2, borderColor: withAlpha(c.edge, 0.3), borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.pill },
          ]}
        />
      ) : null}
      {options.map((opt) => (
        <Pressable
          key={opt.key}
          testID={subId(testID, opt.key)}
          accessibilityRole="tab"
          accessibilityState={{ selected: opt.key === value }}
          accessibilityLabel={opt.label}
          hitSlop={8}
          onLayout={(e) => onOptionLayout(opt.key, e)}
          onPress={() => {
            if (opt.key !== value) haptics.selection();
            onChange(opt.key);
          }}
          style={styles.option}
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
  track: { flexDirection: 'row', alignItems: 'center', gap: space.xs, position: 'relative' },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4 },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: 44, height: 28, borderRadius: radius.pill, zIndex: 1 },
  label: { textAlign: 'center' },
});
