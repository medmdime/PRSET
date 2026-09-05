import React from 'react';

import { Dashboard } from '@/components/dashboard/Dashboard';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { Shortcuts } from '@/components/profile/Shortcuts';
import { Screen } from '@/components/ui/Screen';

/** Profil tab 5.1 (spec 06.1 adapted — no social). Ticket T-053. H-013: title + gear in the native header (see `(profile)/_layout.tsx`). */
export default function ProfileScreen() {
  return (
    <Screen>
      <ProfileHeader />
      <Shortcuts />
      <Dashboard />
    </Screen>
  );
}
