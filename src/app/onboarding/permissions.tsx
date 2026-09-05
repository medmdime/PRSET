import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { IconBell } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { getPermissionStatus, requestPermission as requestNotificationPermission } from '@/lib/notifications';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, space } from '@/theme/tokens';

/** Permissions 0.9 (spec 01 §0.9): explain before the system prompt (T-005 API).
 * Own dock (not OnboardingShell) so the primary can show `loading` while the
 * system prompt is up. */
export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const set = useSettings((s) => s.set);
  const [prompting, setPrompting] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    set({ onboardingStep: 'permissions' });
    void getPermissionStatus().then((s) => {
      if (s === 'denied') setDenied(true);
    });
  }, [set]);

  const goImport = () => {
    set({ onboardingStep: 'import' });
    router.push('/onboarding/import');
  };

  const onEnable = () => {
    if (denied) {
      void Linking.openSettings();
      return;
    }
    setPrompting(true);
    void requestNotificationPermission().finally(() => {
      setPrompting(false);
      goImport();
    });
  };

  return (
    <View style={[styles.fill, { backgroundColor: 'transparent', paddingTop: insets.top }]}>
      <View style={styles.appbar}>
        <IconButton icon={<Text variant="h">‹</Text>} label={t('common.back')} onPress={() => router.back()} />
        <View />
        <View style={styles.backSpacer} />
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 176 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={[styles.bellCircle, { backgroundColor: c.s1 }]}>
            <IconBell size={64} />
          </View>
          <Text variant="h" align="center" accessibilityRole="header">
            {t('onboarding.permissions.title')}
          </Text>
          <Text variant="body" tone="t2" align="center">
            {t('onboarding.permissions.body')}
          </Text>
          <Text variant="caption" tone="t3" align="center">
            {t('onboarding.permissions.later')}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + space.lg, backgroundColor: 'transparent' }]}>
        <Button
          title={t(denied ? 'onboarding.permissions.openSettings' : 'onboarding.permissions.enable')}
          size="lg"
          loading={prompting}
          onPress={onEnable}
        />
        <Button title={t('common.later')} variant="ghost" size="md" onPress={goImport} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  appbar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenMargin,
  },
  backSpacer: { width: 44 },
  content: { paddingHorizontal: screenMargin, gap: space.md, paddingTop: space.sm },
  hero: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
  bellCircle: { width: 96, height: 96, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: screenMargin,
    paddingTop: space.sm,
    gap: space.sm,
  },
});
