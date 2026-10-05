import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Text } from './Text';

export interface ToggleProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  testID?: string;
}

export function Toggle({ value, onValueChange, label, description, disabled, testID }: ToggleProps) {
  const { c } = useTheme();
  const handleChange = (v: boolean) => {
    if (disabled) return;
    haptics.selection();
    onValueChange(v);
  };
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityLabel={label}
      onPress={() => handleChange(!value)}
      disabled={disabled}
      style={[styles.row, label || description ? null : styles.bare, { minHeight: 56, opacity: disabled ? 0.4 : 1 }]}
    >
      {/* Without a label the toggle is only as wide as its switch, so it can sit at the end of a
          row that has its own label. An empty stretching column here took the whole row and
          squeezed that label out of sight (M-029). */}
      {label || description ? (
        <View style={styles.texts}>
          {label ? <Text variant="body">{label}</Text> : null}
          {description ? <Text variant="caption" tone="t3">{description}</Text> : null}
        </View>
      ) : null}
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={handleChange}
        trackColor={{ true: c.success, false: c.t4 }}
        thumbColor="white"
        ios_backgroundColor={c.t4}
        disabled={disabled}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.lg, paddingHorizontal: space.lg, paddingVertical: space.sm },
  texts: { flex: 1, gap: space.xxs },
  // A toggle with no text of its own: no side padding, the row around it has its own.
  bare: { paddingHorizontal: 0 },
});
