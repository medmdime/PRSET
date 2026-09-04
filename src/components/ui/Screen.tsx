import { HeaderHeightContext } from 'expo-router/react-navigation';
import React, { useContext, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';
import { useBottomInset } from '@/components/navigation/BannerSlot';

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
  /**
   * @deprecated H-013: the native stack header renders the title. Ignored;
   * kept so existing call sites compile until follow-ups remove the prop.
   */
  title?: string | React.ReactNode;
  /**
   * @deprecated H-013: moved to the native `headerRight`. Ignored; kept for
   * call-site compatibility.
   */
  accessory?: React.ReactNode;
  fixed?: boolean;
  children?: React.ReactNode;
  /**
   * @deprecated H-013: the native back chevron replaces it. Ignored; kept
   * for call-site compatibility.
   */
  back?: boolean | (() => void);
  /** @deprecated H-013: ignored (see `back`). */
  backIcon?: 'chevron-left' | 'close';
  /** @deprecated H-013: ignored (see `back`). */
  backLabel?: string;
  /** Custom header node rendered above the content (e.g. `<ModalHeader />` for editors). */
  header?: React.ReactNode;
  /** Render the lava-nappe glow behind the top of the screen (H-006). Page background stays `c.bg`. */
  glow?: boolean;
}

/**
 * Screen surface (H-013): margins, bottom inset, scroll. Titles, back
 * buttons and accessories live in the native stack header (`Stack.Screen
 * options` in the `_layout` files) — this component never renders a title
 * row. Scroll views use `contentInsetAdjustmentBehavior="automatic"` so the
 * large native title collapses on scroll. H-006: optional lava-nappe glow
 * behind the top of the screen; page background stays `c.bg`.
 */
export function Screen({
  fixed,
  header,
  glow,
  children,
  contentContainerStyle,
  style,
  title: ignoredTitle,
  accessory: ignoredAccessory,
  back: ignoredBack,
  backIcon: ignoredBackIcon,
  backLabel: ignoredBackLabel,
  ...rest
}: ScreenProps) {
  // Deprecated H-013 props: accepted (call sites still pass them) but never
  // rendered. The `void` marks them used for the unused-vars rule.
  void ignoredTitle;
  void ignoredAccessory;
  void ignoredBack;
  void ignoredBackIcon;
  void ignoredBackLabel;
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  // H-021: the native stack publishes its live header height (0 when the
  // screen is chromeless: onboarding, logger, custom app bars). Scroll views
  // are already inset by the transparent header through
  // `contentInsetAdjustmentBehavior="automatic"`, so they only keep a small
  // gap; fixed screens carry the header height themselves. Before this the
  // status-bar inset was added on top of the automatic one (double gap under
  // every large title).
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // Expanded large-title height = the largest value seen (it shrinks while
  // the title collapses, the content origin does not move).
  const [expandedHeader, setExpandedHeader] = useState(headerHeight);
  if (headerHeight > expandedHeader) setExpandedHeader(headerHeight);
  const topPad = headerHeight > 0 ? (fixed ? headerHeight + space.sm : space.sm) : insets.top + 8;

  if (fixed) {
    return (
      <View
        style={[styles.fill, { backgroundColor: c.bg, paddingTop: topPad, paddingBottom: bottomInset + space.xl }, style as object, contentContainerStyle]}
      >
        {glow ? <GlowBackground /> : null}
        {header ? <View style={styles.margins}>{header}</View> : null}
        {children}
      </View>
    );
  }
  if (glow) {
    // H-023: the ScrollView must be the screen's first descendant for the
    // native large title to collapse (RNScreens walks the first-child chain
    // to find the scroll view). The nappe therefore lives inside the scroll
    // content, anchored to the screen top through the expanded header height
    // (the largest value the stack reported), and scrolls away with the
    // content like a hero.
    return (
      <ScrollView
        {...rest}
        style={[styles.fill, { backgroundColor: c.bg }, style]}
        contentContainerStyle={[styles.margins, { paddingTop: topPad, paddingBottom: bottomInset + space.xl }, contentContainerStyle]}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
      >
        <GlowBackground style={{ top: -(expandedHeader + (headerHeight > 0 ? 0 : insets.top + 8)) }} />
        {header}
        {children}
      </ScrollView>
    );
  }
  return (
    <ScrollView
      {...rest}
      style={[styles.fill, { backgroundColor: c.bg }, style]}
      contentContainerStyle={[styles.margins, { paddingTop: topPad, paddingBottom: bottomInset + space.xl }, contentContainerStyle]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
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
});

const modalStyles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.sm },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  sideLeft: { justifyContent: 'flex-start' },
  sideRight: { justifyContent: 'flex-end' },
  titleWrap: { flex: 2, alignItems: 'center', minWidth: 0 },
  title: { flexShrink: 1 },
});
