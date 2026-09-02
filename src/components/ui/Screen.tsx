import React from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

import { Text } from './Text';

export interface ScreenProps extends ScrollViewProps {
  /** Large title rendered at the top (type.title). Omit for custom headers. */
  title?: string;
  /** Right-side accessory next to the title (icons, buttons). */
  accessory?: React.ReactNode;
  /** Use a plain View instead of a ScrollView (for lists that scroll themselves). */
  fixed?: boolean;
  children?: React.ReactNode;
}

/** Page container: canvas background, safe-area padding, 16-pt margins, optional title row. */
export function Screen({ title, accessory, fixed, children, contentContainerStyle, style, ...rest }: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const header = title ? (
    <View style={styles.titleRow}>
      <Text variant="title">{title}</Text>
      {accessory}
    </View>
  ) : null;

  if (fixed) {
    return (
      <View style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top + space.sm }, style as object]}>
        {header ? <View style={styles.margins}>{header}</View> : null}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      {...rest}
      style={[styles.fill, { backgroundColor: c.bg }, style]}
      contentContainerStyle={[styles.margins, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + 120 }, contentContainerStyle]}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
    >
      {header}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  margins: { paddingHorizontal: screenMargin, gap: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: space.sm },
});
