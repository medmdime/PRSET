import React from 'react';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '@/components/ui';

/** Bibliothèque d'exercices (spec 05.1). Ticket T-041. */
export default function ExercisesScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('exercises.title')}>
      <Text tone="t3">{t('common.search')}</Text>
    </Screen>
  );
}
