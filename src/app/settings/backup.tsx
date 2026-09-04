import React from 'react';
import { useTranslation } from 'react-i18next';

import { GoogleAccountCard } from '@/components/settings/GoogleAccountCard';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';

/** S1 · Sauvegarde: Google Drive account card (spec 08 §S1, tickets T-080/T-082, G-048). */
export default function BackupScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('settings.backup')} accessory={<SettingsBack />}>
      <OfflineBanner />
      <GoogleAccountCard />
    </Screen>
  );
}
