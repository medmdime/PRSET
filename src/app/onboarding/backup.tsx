import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { listWorkouts } from '@/db/repo/workouts';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { restoreFromDrive, sync } from '@/sync/engine';
import { isGoogleConfigured, signIn } from '@/sync/google';
import { space } from '@/theme/tokens';

/** Backup proposal 0.7 (ARCHITECTURE §5, §7): Google Drive, optional, skippable.
 * With `restore=1` (fresh install): sign in, then `restoreFromDrive()`; on
 * `'restored'` the backup's settings (incl. `onboardingDone`) take over and
 * the user lands on the workout tab. */
export default function BackupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; restore?: string }>();
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const restoreFlag = Array.isArray(params.restore) ? params.restore[0] : params.restore;
  const isRestore = mode === 'restore' || restoreFlag === '1';
  const set = useSettings((s) => s.set);
  const [busy, setBusy] = useState(false);
  const configured = isGoogleConfigured();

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

  const connectAndFinish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await signIn();
      if (!res) return;
      // First backup runs in the background; onboarding never waits (T-082).
      void sync('manual');
      showToast({ message: t('onboarding.backup.enabledToast') });
      goDone();
    } catch {
      showToast({ message: t('onboarding.restore.error') });
    } finally {
      setBusy(false);
    }
  };

  const connectAndRestore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await signIn();
      if (!res) return;
      const outcome = await restoreFromDrive();
      if (outcome === 'nothing') {
        showToast({ message: t('sync.nothingFound') });
        goProfile();
        return;
      }
      set({ onboardingDone: true });
      const count = listWorkouts(db).length;
      showToast({ message: t('sync.restored', { count }) });
      router.replace('/(tabs)/workout');
    } catch {
      showToast({ message: t('onboarding.restore.error') });
    } finally {
      setBusy(false);
    }
  };

  if (isRestore) {
    return (
      <OnboardingShell
        primaryTitle={t('onboarding.restore.restore')}
        primaryDisabled={!configured || busy}
        onPrimary={() => void connectAndRestore()}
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
          {!configured ? (
            <Text variant="caption" tone="t4" align="center">
              {t('common.soon')}
            </Text>
          ) : null}
          {busy ? (
            <Text variant="caption" tone="t3" align="center">
              {t('onboarding.restore.progress')}
            </Text>
          ) : null}
          <Button title={t('onboarding.restore.continueWithout')} variant="ghost" size="md" onPress={goProfile} />
        </View>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      primaryTitle={t('onboarding.backup.google')}
      primaryDisabled={!configured || busy}
      onPrimary={() => void connectAndFinish()}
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
        {!configured ? (
          <Text variant="caption" tone="t4" align="center">
            {t('common.soon')}
          </Text>
        ) : null}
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
