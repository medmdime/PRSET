import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { RestoreFlow } from '@/components/backup/RestoreFlow';
import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Button } from '@/components/ui/Button';
import { GoogleMark } from '@/components/ui/GoogleMark';
import { Text } from '@/components/ui/Text';
import { IconCloud } from '@/components/ui/icons';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { sync } from '@/sync/engine';
import { isGoogleConfigured, signIn } from '@/sync/google';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, space } from '@/theme/tokens';

/** Backup proposal 0.7 (ARCHITECTURE §5, §7): Google Drive, optional, skippable.
 * Restore mode renders the shared `RestoreFlow` (spec 09 §R1); the Google CTA
 * is a dedicated white-surface button per Google Sign-In branding, never the
 * generic shell primary. */
export default function BackupScreen() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; restore?: string }>();
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const restoreFlag = Array.isArray(params.restore) ? params.restore[0] : params.restore;
  const isRestore = mode === 'restore' || restoreFlag === '1';
  const set = useSettings((s) => s.set);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const configured = isGoogleConfigured();

  useEffect(() => {
    // In restore mode the step is not advanced until a choice is made.
    if (!isRestore) set({ onboardingStep: 'backup' });
  }, [set, isRestore]);

  useEffect(() => {
    if (isRestore) return;
    let live = true;
    void (async () => {
      try {
        const net = await import('expo-network');
        const state = await net.getNetworkStateAsync();
        if (live) setOffline(!((state.isConnected ?? state.isInternetReachable) ?? true));
      } catch {
        // Offline status unknown: leave the button enabled, sync reports errors.
      }
    })();
    return () => {
      live = false;
    };
  }, [isRestore]);

  const goSupport = () => {
    set({ onboardingStep: 'support' });
    router.push('/onboarding/support');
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
      set({ syncEnabled: true });
      // First backup runs in the background; onboarding never waits (T-082).
      void sync('manual');
      showToast({ message: t('onboarding.backup.enabledToast') });
      goSupport();
    } catch {
      showToast({ message: t('common.error') });
    } finally {
      setBusy(false);
    }
  };

  if (isRestore) {
    return (
      <View style={[styles.restore, { backgroundColor: c.bg }]}>
        <RestoreFlow
          title={t('onboarding.restore.title')}
          body={t('onboarding.restore.body')}
          connectLabel={t('onboarding.backup.google')}
          onDone={(outcome) => {
            if (outcome === 'restored') {
              set({ onboardingDone: true });
              showToast({ message: t('onboarding.restore.doneToast') });
              router.replace('/(tabs)/(workout)/workout');
            } else {
              showToast({ message: t('onboarding.backup.enabledToast') });
              goProfile();
            }
          }}
          onKeepLocal={() => {
            set({ syncEnabled: true });
            goProfile();
          }}
        />
      </View>
    );
  }

  const googleLabel = t('onboarding.backup.google');
  return (
    <OnboardingShell primaryTitle={t('common.later')} onPrimary={goSupport}>
      <View style={styles.hero}>
        <View style={[styles.cloudCircle, { backgroundColor: c.s1 }]}>
          <IconCloud size={64} color={c.t1} />
        </View>
        <Text variant="h" align="center" accessibilityRole="header">
          {t('onboarding.backup.title')}
        </Text>
        <Text variant="body" tone="t2" align="center">
          {t('onboarding.backup.body')}
        </Text>
        <Button
          title={googleLabel}
          variant="primary"
          size="lg"
          leading={<GoogleMark />}
          textColor={c.ink}
          accessibilityLabel={googleLabel}
          disabled={!configured || busy || offline}
          loading={busy}
          onPress={() => void connectAndFinish()}
          style={{ backgroundColor: c.primary }}
        />
        {!configured ? (
          <Text variant="caption" tone="t4" align="center">
            {t('google.notConfigured')}
          </Text>
        ) : null}
        {offline ? (
          <Text variant="caption" tone="t4" align="center">
            {t('common.offlineHint')}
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
  cloudCircle: { width: 96, height: 96, borderRadius: radius.avatar, alignItems: 'center', justifyContent: 'center' },
  restore: { flex: 1, paddingTop: space.xxl, paddingHorizontal: screenMargin },
});
