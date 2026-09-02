import React from 'react';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '@/components/ui';

/** Accueil — personal journal (spec 02, adapted: no social feed without a backend). Ticket T-050. */
export default function HomeScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('home.title')}>
      <Text tone="t3">{t('home.emptyTitle')}</Text>
    </Screen>
  );
}
