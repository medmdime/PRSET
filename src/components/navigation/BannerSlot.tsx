import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore, TAB_BAR_HEIGHT } from '@/store/ui';

export function BannerSlot({ children }: { children?: React.ReactNode }) {
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  if (!children || bannerHeight === 0) return null;
  return <View style={[styles.slot, { bottom: TAB_BAR_HEIGHT, height: bannerHeight }]}>{children}</View>;
}

export function useBottomInset(): number {
  const bannerHeight = useUiStore((s) => s.bannerHeight);
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + insets.bottom + bannerHeight;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, zIndex: 10 },
});
