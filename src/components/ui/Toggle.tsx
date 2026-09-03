import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Text } from './Text';

export interface ToggleProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function Toggle({ value, onValueChange, label, description, disabled }: ToggleProps) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { minHeight: 48, opacity: disabled ? 0.4 : 1 }]}>
      <View style={styles.texts}>
        {label ? <Text variant="body">{label}</Text> : null}
        {description ? <Text variant="caption" tone="t3">{description}</Text> : null}
      </View>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled: !!disabled }}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: c.success, false: c.t4 }}
        thumbColor="white"
        ios_backgroundColor={c.t4}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.lg, paddingVertical: space.sm },
  texts: { flex: 1, gap: 2 },
});
