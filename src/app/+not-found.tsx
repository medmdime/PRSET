// Catch-all for unknown routes (G-063): expo-router renders this screen when
// no route matches — including unknown `prset://` paths that `+native-intent`
// passes through unchanged. EmptyState + a link back to the Séance tab.
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen>
      <EmptyState title={t('links.unknown')} cta={{ title: t('tabs.workout'), onPress: () => router.replace('/(tabs)/(workout)/workout') }} />
    </Screen>
  );
}
