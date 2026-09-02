import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { space, touch } from '@/theme/tokens';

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
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.row, { minHeight: touch.min, opacity: disabled ? 0.4 : 1 }]}
    >
      <View style={styles.texts}>
        {label ? <Text variant="body">{label}</Text> : null}
        {description ? <Text variant="caption" tone="t3">{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: c.success, false: c.s2 }}
        thumbColor="white"
        ios_backgroundColor={c.s2}
        disabled={disabled}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.lg, paddingVertical: space.sm },
  texts: { flex: 1, gap: 2 },
});
