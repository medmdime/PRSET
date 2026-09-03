import React from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';
import { useBottomInset } from '@/components/navigation/BannerSlot';

import { Text } from './Text';

export interface ScreenProps extends ScrollViewProps {
  /** Plain titles render in the board screen-title style; pass a node (e.g. `Wordmark`) for branded headers. */
  title?: string | React.ReactNode;
  accessory?: React.ReactNode;
  fixed?: boolean;
  children?: React.ReactNode;
}

export function Screen({ title, accessory, fixed, children, contentContainerStyle, style, ...rest }: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const header = title ? (
    <View style={styles.titleRow}>
      {typeof title === 'string' ? <Text variant="screenTitle">{title}</Text> : title}
      {accessory}
    </View>
  ) : null;

  if (fixed) {
    return (
      <View
        style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: bottomInset + space.xl }, style as object, contentContainerStyle]}
      >
        {header ? <View style={styles.margins}>{header}</View> : null}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      {...rest}
      style={[styles.fill, { backgroundColor: c.bg }, style]}
      contentContainerStyle={[styles.margins, { paddingTop: insets.top + 8, paddingBottom: bottomInset + space.xl }, contentContainerStyle]}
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
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 14 },
});
