import React from 'react';
import { useTranslation } from 'react-i18next';

import { DataRows } from '@/components/settings/DataRows';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Screen } from '@/components/ui/Screen';

/** S8 · Données: import/export rows + media cache clear (spec 09 › Données, T-072). */
export default function DataScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('settings.data')} accessory={<SettingsBack />}>
      <DataRows />
    </Screen>
  );
}
