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
      style={[styles.row, { minHeight: 56, opacity: disabled ? 0.4 : 1 }]}
    >
      <View style={styles.texts}>
        {label ? <Text variant="body">{label}</Text> : null}
        {description ? <Text variant="caption" tone="t3">{description}</Text> : null}
      </View>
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
});
