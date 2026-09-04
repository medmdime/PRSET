import React from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';
import { useBottomInset } from '@/components/navigation/BannerSlot';

import { IconButton } from './IconButton';
import { Text } from './Text';

export interface ScreenProps extends ScrollViewProps {
  /** Plain titles render in the board screen-title style; pass a node (e.g. `Wordmark`) for branded headers. */
  title?: string | React.ReactNode;
  accessory?: React.ReactNode;
  fixed?: boolean;
  children?: React.ReactNode;
  /** Show a back chevron at the start of the title row. `true` goes back (or home), a function is called as is. */
  back?: boolean | (() => void);
  /** Override the back icon (e.g. `close` when the screen is presented as a modal) with its a11y label. */
  backIcon?: 'chevron-left' | 'close';
  backLabel?: string;
}

export function Screen({ title, accessory, fixed, back, backIcon, backLabel, children, contentContainerStyle, style, ...rest }: ScreenProps) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const goBack = () => {
    if (typeof back === 'function') {
      back();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };
  const backButton = back ? <IconButton icon={backIcon ?? 'chevron-left'} size={44} label={backLabel ?? t('common.back')} onPress={goBack} /> : null;
  const header =
    title || backButton ? (
      <View style={styles.titleRow}>
        {backButton}
        <View style={styles.titleContent}>{typeof title === 'string' ? <Text variant="screenTitle" numberOfLines={2}>{title}</Text> : title}</View>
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
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: space.titleGap },
  titleContent: { flex: 1 },
});
