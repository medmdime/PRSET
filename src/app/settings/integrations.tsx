import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HealthCard } from '@/components/settings/HealthCard';
import { StravaCard } from '@/components/settings/StravaCard';
import { StravaQueue } from '@/components/settings/StravaQueue';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** S7 · Intégrations: Strava (T-100) + Health (T-113) cards. */
export default function IntegrationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  return (
    <Screen title={t('settings.integrations')} back={goBack}>
      {/* T-101: the failed/pending publications list lives in the card's queueSlot. */}
      <StravaCard queueSlot={<StravaQueue />} />
      <View style={styles.health}>
        <Text variant="micro" tone="t3">
          {t('settings.pages.integrations.healthSection')}
        </Text>
        <HealthCard />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  health: { gap: space.sm },
});
