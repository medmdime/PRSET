import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Dashboard } from '@/components/dashboard/Dashboard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { Shortcuts } from '@/components/profile/Shortcuts';
import { DataRows } from '@/components/settings/DataRows';
import { GoogleAccountCard } from '@/components/settings/GoogleAccountCard';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

/** Profil tab 5.1 (spec 06.1 adapted — no social). Ticket T-053. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen
      title={t('profile.title')}
      accessory={<IconButton icon={<Text variant="headline">⚙️</Text>} label={t('profile.settings')} size={44} onPress={() => router.push('/settings')} />}
    >
      <ProfileHeader />
      <Shortcuts />
      <Dashboard />
      {/* Temporary mount (T-080): T-110 moves this card to the top of Réglages. */}
      <GoogleAccountCard />
      {/* TODO(T-110): move into Réglages › Données. Temporary mount (T-072 §4). */}
      <Text variant="micro" tone="t3">
        {t('settings.data')}
      </Text>
      <DataRows />
    </Screen>
  );
}
