import React, { createContext, useContext } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore } from '@/store/ui';

/**
 * Height of the native tab bar above the bottom safe-area inset. There is no
 * JavaScript API to measure the platform's bar, so these are the platform
 * metrics: 49–50 pt for `UITabBar` (the floating bar of iOS 26 sits in the
 * same band), 80 dp for Material bottom navigation.
 */
export const TAB_BAR_HEIGHT = Platform.OS === 'android' ? 80 : 50;

/**
 * Whether tab content extends under the tab bar. On iOS it does (the bar is
 * translucent and lists scroll beneath it), so lists pad their end by the bar
 * height. On Android the tab navigator ends the content above its bar.
 */
const TAB_CONTENT_RUNS_UNDER_BAR = Platform.OS !== 'android';

/**
 * True only inside the tab navigator (provided by `src/app/(tabs)/_layout.tsx`).
 * Screens pushed on the root stack (routine detail, settings, exercise sheet)
 * have no tab bar under them, so their bottom inset is the safe area only.
 */
export const TabBarPresenceContext = createContext(false);

export function BannerSlot({ children }: { children?: React.ReactNode }) {
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  const insets = useSafeAreaInsets();
  const inTabBar = useContext(TabBarPresenceContext);
  if (!children) return null;
  return (
    <View style={[styles.slot, { bottom: (inTabBar ? TAB_BAR_HEIGHT : 0) + insets.bottom, height: bannerHeight }]}>
      <View style={styles.fill}>{children}</View>
    </View>
  );
}

/**
 * Space a scrollable screen must leave at its end so the last row clears what
 * floats above it: the tab bar (where content runs under it), the home
 * indicator, and the docked session bar when a workout is in progress.
 */
export function useBottomInset(): number {
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  const insets = useSafeAreaInsets();
  const inTabBar = useContext(TabBarPresenceContext);
  if (!inTabBar) return insets.bottom + bannerHeight;
  return (TAB_CONTENT_RUNS_UNDER_BAR ? TAB_BAR_HEIGHT + insets.bottom : 0) + bannerHeight;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, zIndex: 10 },
  fill: { flex: 1 },
});
