// Offline banner (spec 09 §G, ticket G-048): shown on screens that need
// network (backup, Strava, Drive import). Informational only — it never
// disables the UI. Network state comes from expo-network (docs/STACK.md §4,
// "network state"); expo-network exposes no subscription, so the state is
// checked on mount and re-polled while mounted.

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Text } from './Text';

async function checkOnline(): Promise<boolean> {
  try {
    const net = await import('expo-network');
    const state = await net.getNetworkStateAsync();
    return (state.isConnected ?? state.isInternetReachable) ?? true;
  } catch {
    return true;
  }
}

export function OfflineBanner() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let mounted = true;
    const refresh = async (): Promise<void> => {
      const online = await checkOnline();
      if (mounted) setOffline(!online);
    };
    void refresh();
    const id = setInterval(() => void refresh(), 15000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  if (!offline) return null;
  return (
    <View style={[styles.banner, { backgroundColor: c.s2, borderColor: c.line }]} accessibilityRole="alert">
      <Text variant="caption" tone="t2" align="center">
        {t('common.offlineBanner')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
});
