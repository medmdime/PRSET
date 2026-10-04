import { BottomSheetTextInput } from '@expo/ui/community/bottom-sheet';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type } from '@/theme/tokens';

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
  /**
   * G-073: set when the field renders inside a `Sheet`. The drop-in sheet
   * input is a plain `TextInput` re-export and the native sheet moves with
   * the keyboard by itself; the branch stays so every call site keeps its
   * `inSheet` prop unchanged.
   */
  inSheet?: boolean;
  /**
   * G-074: ref forwarded to the underlying input (both plain and sheet
   * variants) so a form can move focus, e.g. return key "next" focuses the
   * following field.
   */
  inputRef?: React.Ref<TextInput>;
}

export function Field({ label, value, onChangeText, placeholder, error, left, right, multiline, maxLength, inSheet, inputRef, style, returnKeyType, blurOnSubmit, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  // I-003: the keyboard goes down easily — single-line fields default to
  // `returnKeyType="done"` + `blurOnSubmit`; multiline keeps the newline key
  // and stays open (no input accessory anywhere, drag dismiss is enough).
  const resolvedReturnKeyType = returnKeyType ?? (multiline ? undefined : 'done');
  const resolvedBlurOnSubmit = blurOnSubmit ?? !multiline;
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
            backgroundColor: c.s2,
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
        {inSheet ? (
          <BottomSheetTextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={c.t3}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            multiline={multiline}
            maxLength={maxLength}
            returnKeyType={resolvedReturnKeyType}
            blurOnSubmit={resolvedBlurOnSubmit}
            style={[styles.input, type.body, { color: c.t1 }]}
            {...rest}
          />
        ) : (
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={c.t3}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            multiline={multiline}
            maxLength={maxLength}
            returnKeyType={resolvedReturnKeyType}
            blurOnSubmit={resolvedBlurOnSubmit}
            style={[styles.input, type.body, { color: c.t1 }]}
            {...rest}
          />
        )}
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
  testID?: string;
}

export function NumberDisplayField({ value, placeholder, focused, onPress, width = 64, align = 'center', testID }: NumberDisplayFieldProps) {
  const { c } = useTheme();
  return (
    <Pressable
      testID={testID}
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
          // G-067: values shrink instead of clipping ("154,3" cut off) — padding stays ≤ 4.
          paddingHorizontal: space.xs,
        },
      ]}
    >
      <Text variant="num" tone={value == null ? 't3' : 't1'} style={{ textAlign: align }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {value ?? placeholder ?? '—'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.s6 },
  label: { marginLeft: space.xxs },
  inputWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg },
  input: { flex: 1, paddingVertical: space.md },
  right: { marginLeft: space.sm },
  left: { marginRight: space.sm },
  multiline: { minHeight: 96, alignItems: 'flex-start', paddingTop: space.sm },
  error: { marginLeft: space.xxs },
  numberWrap: {},
});
