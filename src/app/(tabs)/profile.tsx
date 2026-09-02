import React from 'react';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '@/components/ui';

/** Profil & dashboard (spec 06). Ticket T-060. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('profile.title')}>
      <Text tone="t3">{t('profile.dashboard')}</Text>
    </Screen>
  );
}
