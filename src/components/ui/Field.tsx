import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';

import { Text } from './Text';

export interface FieldProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  error?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  multiline?: boolean;
  maxLength?: number;
}

export function Field({ label, value, onChangeText, placeholder, error, left, right, multiline, maxLength, style, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      {label ? (
        <Text variant="caption" tone="t2" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: c.s1,
            borderColor: error ? c.fail : focused ? c.edge : c.line,
            borderWidth: focused || error ? 1 : StyleSheet.hairlineWidth,
            borderRadius: radius.md,
            minHeight: 48,
          },
          multiline ? styles.multiline : null,
          style as object,
        ]}
      >
        {left ? <View style={styles.left}>{left}</View> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.t3}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline={multiline}
          maxLength={maxLength}
          style={[styles.input, { color: c.t1, fontFamily: fonts.sans }]}
          {...rest}
        />
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {error ? (
        <Text variant="caption" tone="fail" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export interface NumberDisplayFieldProps {
  value: string | null;
  placeholder?: string;
  focused: boolean;
  onPress: () => void;
  width?: number;
  align?: 'center' | 'left' | 'right';
}

export function NumberDisplayField({ value, placeholder, focused, onPress, width = 64, align = 'center' }: NumberDisplayFieldProps) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ?? placeholder ?? 'field'}
      onPress={onPress}
      style={[
        styles.numberWrap,
        {
          width,
          height: 40,
          backgroundColor: c.s2,
          borderColor: focused ? c.edge : c.line,
          borderWidth: focused ? 1 : StyleSheet.hairlineWidth,
          borderRadius: radius.md,
          justifyContent: 'center',
          alignItems: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
          paddingHorizontal: space.sm,
        },
      ]}
    >
      <Text variant="num" tone={value == null ? 't3' : 't1'} style={{ textAlign: align }}>
        {value ?? placeholder ?? '—'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { marginLeft: 2 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg },
  input: { flex: 1, fontSize: 16, paddingVertical: space.md },
  right: { marginLeft: space.sm },
  left: { marginRight: space.sm },
  multiline: { minHeight: 96, alignItems: 'flex-start', paddingTop: space.sm },
  error: { marginLeft: 2 },
  numberWrap: {},
});
