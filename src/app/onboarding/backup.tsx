import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** Backup proposal 0.7 (ARCHITECTURE §5, §7): Google Drive, optional, skippable.
 * Google Sign-In is T-080 and restore is T-082 — the primary CTA stays
 * disabled with a "Bientôt" caption until then. */
export default function BackupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; restore?: string }>();
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const restoreFlag = Array.isArray(params.restore) ? params.restore[0] : params.restore;
  const isRestore = mode === 'restore' || restoreFlag === '1';
  const set = useSettings((s) => s.set);

  useEffect(() => {
    // In restore mode the step is not advanced until a choice is made.
    if (!isRestore) set({ onboardingStep: 'backup' });
  }, [set, isRestore]);

  const goDone = () => {
    set({ onboardingStep: 'done' });
    router.push('/onboarding/done');
  };

  const goProfile = () => {
    set({ onboardingStep: 'profile' });
    router.push('/onboarding/profile');
  };

  if (isRestore) {
    return (
      <OnboardingShell
        primaryTitle={t('onboarding.backup.google')}
        primaryDisabled
        onPrimary={() => {}}
        secondaryTitle={t('onboarding.restore.fresh')}
        onSecondary={goProfile}
      >
        <View style={styles.hero}>
          <Text variant="hLg" align="center">
            ☁︎
          </Text>
          <Text variant="h" align="center" accessibilityRole="header">
            {t('onboarding.restore.title')}
          </Text>
          <Text variant="body" tone="t2" align="center">
            {t('onboarding.restore.body')}
          </Text>
          {/* TODO(T-080): wire signIn() here; TODO(T-082): findBackupFile()/restoreFromDrive(). */}
          <Text variant="caption" tone="t4" align="center">
            {t('common.soon')}
          </Text>
          <Button title={t('onboarding.restore.continueWithout')} variant="ghost" size="md" onPress={goProfile} />
        </View>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      primaryTitle={t('onboarding.backup.google')}
      primaryDisabled
      onPrimary={() => {}}
      secondaryTitle={t('common.later')}
      onSecondary={goDone}
    >
      <View style={styles.hero}>
        <Text variant="hLg" align="center">
          ☁︎
        </Text>
        <Text variant="h" align="center" accessibilityRole="header">
          {t('onboarding.backup.title')}
        </Text>
        <Text variant="body" tone="t2" align="center">
          {t('onboarding.backup.body')}
        </Text>
        {/* TODO(T-080): wire signIn() here, then sync() in background (T-082). */}
        <Text variant="caption" tone="t4" align="center">
          {t('common.soon')}
        </Text>
        <Text variant="caption" tone="t4" align="center">
          {t('onboarding.backup.footnote')}
        </Text>
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
});
