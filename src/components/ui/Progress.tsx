import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/**
 * Determinate progress bar (screen spec 09, I3 parsing + I5 running): a 4-pt
 * track in `c.s1` with a `c.primary` fill, exposed as an a11y `progressbar`
 * carrying its 0–100 value.
 */
export function Progress({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const now = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now }}
      style={[styles.track, { backgroundColor: c.s1 }, style]}
    >
      <View style={[styles.fill, { backgroundColor: c.primary, width: `${now}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 4, borderRadius: radius.xs, overflow: 'hidden' },
  fill: { height: 4, borderRadius: radius.xs },
});
