// I5 import progress (screen spec 09): non-blocking. The runner promise
// lives outside any screen, so leaving keeps it running; a notification
// fires at the end. "Continuer" returns to the caller (onboarding backup
// step) or back to Réglages.

import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { startImport } from '@/components/import/start-import';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { toWorkoutTrees } from '@/import/convert';
import { showToast } from '@/store/toast';
import { useImportStore } from '@/store/import';

export default function ProgressScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const status = useImportStore((s) => s.status);
  const done = useImportStore((s) => s.done);
  const total = useImportStore((s) => s.total);
  const imported = useImportStore((s) => s.imported);
  const skipped = useImportStore((s) => s.skipped);
  const error = useImportStore((s) => s.error);
  const returnTo = useImportStore((s) => s.returnTo);
  const parsed = useImportStore((s) => s.parsed);
  const decisions = useImportStore((s) => s.decisions);
  const fileName = useImportStore((s) => s.fileName);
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

  const onRetry = () => {
    if (!parsed) {
      router.back();
      return;
    }
    const resolved = Object.fromEntries(Object.entries(decisions).filter(([, v]) => typeof v === 'string')) as Record<
      string,
      string
    >;
    startImport({
      trees: toWorkoutTrees(parsed, resolved),
      source: parsed.source,
      fileName,
      mappings: resolved,
      notifyTitle: t('import.progress.notificationTitle'),
      notifyBody: (n) => t('import.progress.notificationBody', { count: n, source: t(`import.sources.${parsed.source}` as 'import.sources.hevy') }),
    });
  };

  const ratio = total > 0 ? Math.min(1, done / total) : 0;

  return (
    <Screen title={t('import.screenTitle')} back>
      {status === 'error' ? (
        <>
          <Text variant="hSm">{t('import.progress.failed', { reason: error ?? '' })}</Text>
          <Button title={t('common.retry')} size="lg" onPress={onRetry} />
        </>
      ) : (
        <>
          <Text variant="hSm">
            {status === 'done' ? t('import.progress.done', { count: imported }) : t('import.progress.running', { done, total })}
          </Text>
          <Progress value={ratio} />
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

