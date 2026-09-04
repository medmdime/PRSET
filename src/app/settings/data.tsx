import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { DataRows } from '@/components/settings/DataRows';
import { Section } from '@/components/settings/Section';
import { ImportEntryRow } from '@/components/import/ImportEntryRow';
import { Screen } from '@/components/ui/Screen';

/** S8 · Données: import entry (T-071) + export rows and media cache clear (T-072, moved here by F-012). */
export default function DataScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  return (
    <Screen title={t('settings.data')} back={goBack}>
      <Section title={t('settings.pages.data.importSection')}>
        <ImportEntryRow />
      </Section>
      <DataRows />
    </Screen>
  );
}
