import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Screen } from '@/components/ui/Screen';

/** S7 · Intégrations: Strava (T-100) + Health (T-113) cards — "Bientôt" until done. */
export default function IntegrationsScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('settings.integrations')} accessory={<SettingsBack />}>
      <Section>
        <Row label="Strava" caption={t('strava.explain')} value={t('common.soon')} />
      </Section>
      <Section title={t('settings.pages.integrations.healthSection')}>
        <Row label={t('settings.pages.integrations.health')} value={t('settings.pages.integrations.healthSoon')} />
      </Section>
    </Screen>
  );
}
