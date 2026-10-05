import React, { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore } from '@/store/ui';

/**
 * Height of the tab bar (`AppTabBar`) above the bottom safe-area inset. The
 * bar floats over the tab screens on both platforms, so lists pad their end
 * by this height (`useBottomInset`).
 */
export const TAB_BAR_HEIGHT = 50;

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
  return (inTabBar ? TAB_BAR_HEIGHT : 0) + insets.bottom + bannerHeight;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, zIndex: 10 },
  fill: { flex: 1 },
});
