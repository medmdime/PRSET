import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { db } from '@/db/client';
import { getLastImport } from '@/db/repo/imports';
import { useLocale } from '@/lib/locale';
import { useImportStore } from '@/store/import';

/**
 * Réglages › Données import entry (G-049 §2): a single row pushing `/import`
 * (source screen I1, which also offers the generic CSV-file path) with the
 * last-import caption (`settings.pages.data.lastImport` from `getLastImport`)
 * underneath. Shows live progress while an import runs.
 */
export function ImportEntryRow({ returnTo }: { returnTo?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const status = useImportStore((s) => s.status);
  const done = useImportStore((s) => s.done);
  const total = useImportStore((s) => s.total);
  const [last] = useState(() => getLastImport(db));

  const running = status === 'importing' ? t('import.progress.running', { done, total }) : undefined;
  const caption = last
    ? t('settings.pages.data.lastImport', {
        source: t(`import.sources.${last.source}` as 'import.sources.hevy'),
        count: last.workoutCount,
        date: format(new Date(last.importedAt), 'd MMM', { locale: locale === 'en' ? enUS : fr }),
      })
    : undefined;

  return (
    <Row
      label={t('import.screenTitle')}
      caption={caption}
      value={running}
      chevron
      onPress={() => {
        if (returnTo) router.push({ pathname: '/import', params: { from: returnTo } });
        else router.push('/import');
      }}
    />
  );
}
