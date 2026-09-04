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
import { GlowBackground } from './GlowBackground';

export interface ModalHeaderProps {
  title: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

/**
 * Compact modal app bar (spec 04 editor / 05 editor): 56-pt row, `headline`
 * 17/600 title centred on one line with ellipsis, leading + trailing action
 * slots. The 34-pt display title is never used in this `modal` mode.
 */
export function ModalHeader({ title, leading, trailing }: ModalHeaderProps) {
  return (
    <View style={modalStyles.bar}>
      <View style={[modalStyles.side, modalStyles.sideLeft]}>{leading}</View>
      <View style={modalStyles.titleWrap}>
        <Text variant="headline" numberOfLines={1} ellipsizeMode="tail" align="center" style={modalStyles.title}>
          {title}
        </Text>
      </View>
      <View style={[modalStyles.side, modalStyles.sideRight]}>{trailing}</View>
    </View>
  );
}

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
  /** Custom header node rendered in place of the default title row (e.g. `<ModalHeader />` for editors). */
  header?: React.ReactNode;
  /** Render the lava-nappe glow behind the top of the screen (H-006). Page background stays `c.bg`. */
  glow?: boolean;
}

export function Screen({ title, accessory, fixed, back, backIcon, backLabel, header, glow, children, contentContainerStyle, style, ...rest }: ScreenProps) {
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
  const defaultHeader =
    title || backButton ? (
      <View style={styles.titleRow}>
        {backButton}
        <View style={styles.titleContent}>{typeof title === 'string' ? <Text variant="screenTitle" numberOfLines={2}>{title}</Text> : title}</View>
        {accessory}
      </View>
    ) : null;
  const headerNode = header ?? defaultHeader;

  if (fixed) {
    return (
      <View
        style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: bottomInset + space.xl }, style as object, contentContainerStyle]}
      >
        {glow ? <GlowBackground /> : null}
        {headerNode ? <View style={styles.margins}>{headerNode}</View> : null}
        {children}
      </View>
    );
  }
  if (glow) {
    // The glow stays pinned above the fold while the list scrolls over it:
    // the ScrollView itself is transparent, the page background stays c.bg.
    return (
      <View style={[styles.fill, { backgroundColor: c.bg }]}>
        <GlowBackground />
        <ScrollView
          {...rest}
          style={[styles.fill, style]}
          contentContainerStyle={[styles.margins, { paddingTop: insets.top + 8, paddingBottom: bottomInset + space.xl }, contentContainerStyle]}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
        >
          {headerNode}
          {children}
        </ScrollView>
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
      {headerNode}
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

const modalStyles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.sm },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  sideLeft: { justifyContent: 'flex-start' },
  sideRight: { justifyContent: 'flex-end' },
  titleWrap: { flex: 2, alignItems: 'center', minWidth: 0 },
  title: { flexShrink: 1 },
});
