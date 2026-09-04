import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import type { ImportSource } from '@/domain/enums';
import { useImportStore } from '@/store/import';

/**
 * Réglages › Données import rows (ticket T-071 §7; T-110 owns the section).
 * Shows live progress while an import runs.
 */
export function ImportEntryRow({ returnTo }: { returnTo?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const status = useImportStore((s) => s.status);
  const done = useImportStore((s) => s.done);
  const total = useImportStore((s) => s.total);

  const go = (source: ImportSource) => {
    if (returnTo) router.push({ pathname: '/import', params: { source, from: returnTo } });
    else router.push({ pathname: '/import', params: { source } });
  };
  const running = status === 'importing' ? t('import.progress.running', { done, total }) : undefined;

  return (
    <>
      <Row label={t('settings.pages.data.importHevy')} value={running} chevron onPress={() => go('hevy')} />
      <Row label={t('settings.pages.data.importStrong')} value={running} chevron onPress={() => go('strong')} />
    </>
  );
}
