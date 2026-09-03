import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { StravaCard } from '@/components/settings/StravaCard';
import { StravaQueue } from '@/components/settings/StravaQueue';
import { Screen } from '@/components/ui/Screen';

/** S7 · Intégrations: Strava (T-100) + Health (T-113) cards — "Bientôt" until done. */
export default function IntegrationsScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('settings.integrations')} accessory={<SettingsBack />}>
      {/* T-101: the failed/pending publications list lives in the card's queueSlot. */}
      <StravaCard queueSlot={<StravaQueue />} />
      <Section title={t('settings.pages.integrations.healthSection')}>
        <Row label={t('settings.pages.integrations.health')} value={t('settings.pages.integrations.healthSoon')} />
      </Section>
    </Screen>
  );
}
