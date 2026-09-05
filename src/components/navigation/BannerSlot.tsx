import React, { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore, TAB_BAR_HEIGHT } from '@/store/ui';

/**
 * I-016: true only inside the tab navigator (provided by
 * `src/app/(tabs)/_layout.tsx`). Pushed screens on the root stack (routine
 * detail, settings pages, exercise modal) render no tab bar, so down there
 * the bottom inset skips `TAB_BAR_HEIGHT`.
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

export function useBottomInset(): number {
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  const insets = useSafeAreaInsets();
  // Outside the tabs there is no tab bar: safe-area bottom + banner only.
  // The floating mini workout card (I-001) counts as banner height wherever
  // it is mounted, since it reports through the same store value.
  const inTabBar = useContext(TabBarPresenceContext);
  return (inTabBar ? TAB_BAR_HEIGHT : 0) + insets.bottom + bannerHeight;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, zIndex: 10 },
  fill: { flex: 1 },
});
