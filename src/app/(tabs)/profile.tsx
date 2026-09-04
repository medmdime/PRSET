import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Dashboard } from '@/components/dashboard/Dashboard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { Shortcuts } from '@/components/profile/Shortcuts';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';

/** Profil tab 5.1 (spec 06.1 adapted — no social). Ticket T-053. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen
      title={t('profile.title')}
      glow
      accessory={<IconButton icon="settings" label={t('profile.settings')} size={44} onPress={() => router.push('/settings')} />}
    >
      <ProfileHeader />
      <Shortcuts />
      <Dashboard />
    </Screen>
  );
}
