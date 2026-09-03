import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { Shortcuts } from '@/components/profile/Shortcuts';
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
      {/* T-054 mounts <Dashboard /> here; until then the shortcuts only. */}
    </Screen>
  );
}
