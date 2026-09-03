import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Text } from '@/components/ui/Text';
import { getPermissionStatus, requestPermission as requestNotificationPermission } from '@/lib/notifications';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** Permissions 0.9 (spec 01 §0.9): explain before the system prompt (T-005 API). */
export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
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
    <OnboardingShell
      primaryTitle={t(denied ? 'onboarding.permissions.openSettings' : 'onboarding.permissions.enable')}
      primaryDisabled={prompting}
      onPrimary={onEnable}
      secondaryTitle={t('common.later')}
      onSecondary={goImport}
    >
      <View style={styles.hero}>
        <Text variant="hLg" align="center">
          🔔
        </Text>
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
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
});
