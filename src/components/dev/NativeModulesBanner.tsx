import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { missingNativeModules, nativeModuleProbesFor } from '@/lib/native-modules';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/**
 * K-005: names the native modules missing from an outdated dev client and
 * tells the developer to rebuild it. `__DEV__` only, dismissible, warm text
 * on `s2`. Returns null in production and when nothing is missing.
 */
export function NativeModulesBanner() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const [dismissed, setDismissed] = useState(false);
  const missing = useMemo(() => {
    if (!__DEV__) return [];
    try {
      return missingNativeModules(nativeModuleProbesFor(Platform.OS));
    } catch {
      return [];
    }
  }, []);
  const insets = useSafeAreaInsets();
  if (!__DEV__ || dismissed || missing.length === 0) return null;
  return (
    <View style={[styles.banner, { backgroundColor: c.s2, borderColor: c.line, paddingTop: insets.top + space.sm }]}>
      <Text variant="caption" tone="warm" style={styles.message}>
        {t('nativeModules.message', { modules: missing.join(', ') })}
      </Text>
      <Pressable
        onPress={() => setDismissed(true)}
        accessibilityRole="button"
        accessibilityLabel={t('nativeModules.dismiss')}
        hitSlop={8}
        style={styles.dismiss}
      >
        <Text variant="headline" tone="warm">
          ✕
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  message: { flex: 1 },
  dismiss: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
