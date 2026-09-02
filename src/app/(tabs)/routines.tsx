import React from 'react';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '@/components/ui';

/** Routines & dossiers (spec 04). Ticket T-040. */
export default function RoutinesScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('routines.title')}>
      <Text tone="t3">{t('routines.explore')}</Text>
    </Screen>
  );
}
