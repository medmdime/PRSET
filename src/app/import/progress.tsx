// I5 import progress (screen spec 09): non-blocking. The runner promise
// lives outside any screen, so leaving keeps it running; a notification
// fires at the end. "Continuer" returns to the caller (onboarding backup
// step) or back to Réglages.

import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/store/toast';
import { useImportStore } from '@/store/import';
import { useTheme } from '@/theme/ThemeProvider';

export default function ProgressScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const status = useImportStore((s) => s.status);
  const done = useImportStore((s) => s.done);
  const total = useImportStore((s) => s.total);
  const imported = useImportStore((s) => s.imported);
  const skipped = useImportStore((s) => s.skipped);
  const error = useImportStore((s) => s.error);
  const returnTo = useImportStore((s) => s.returnTo);
  const toasted = useRef(false);

  useEffect(() => {
    if (status === 'done' && !toasted.current) {
      toasted.current = true;
      showToast({ message: t('import.progress.done', { count: imported }), durationMs: 4000 });
    }
  }, [status, imported, t]);

  const onContinue = () => {
    // `returnTo` arrives via the `?from=` query string: only the known
    // onboarding target is allowed through (G-063). Anything else — a stale
    // or forged value — falls back to back() instead of navigating anywhere.
    if (returnTo === '/onboarding/backup') router.replace(returnTo);
    else router.back();
  };

  const ratio = total > 0 ? Math.min(1, done / total) : 0;

  return (
    <Screen title={t('import.screenTitle')}>
      {status === 'error' ? (
        <>
          <Text variant="hSm">{t('import.progress.failed', { reason: error ?? '' })}</Text>
          <Button title={t('common.retry')} size="lg" onPress={() => router.back()} />
        </>
      ) : (
        <>
          <Text variant="hSm">
            {status === 'done' ? t('import.progress.done', { count: imported }) : t('import.progress.running', { done, total })}
          </Text>
          <View accessibilityRole="progressbar" style={[styles.track, { backgroundColor: c.s1 }]}>
            <View style={[styles.fill, { backgroundColor: c.primary, width: `${Math.round(ratio * 100)}%` }]} />
          </View>
          <Text variant="bodySm" tone="t2">
            {t('import.background')}
          </Text>
          {status === 'done' && skipped > 0 ? (
            <Text variant="caption" tone="t3">
              {t('import.duplicates', { count: skipped })}
            </Text>
          ) : null}
          <Button title={t('common.continue')} size="lg" onPress={onContinue} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
});
