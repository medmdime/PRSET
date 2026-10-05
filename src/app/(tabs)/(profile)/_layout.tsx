import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { headerActions } from '@/components/navigation/header-actions';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

/** Profile tab stack (H-013): native large title + the settings gear as a header button. */
export default function ProfileTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const onSettings = useCallback(() => router.push('/settings'), [router]);
  return (
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="profile"
        options={{
          title: t('profile.title'),
          ...headerActions({ right: [{ kind: 'icon', icon: 'settings', label: t('profile.settings'), onPress: onSettings }] }),
        }}
      />
    </Stack>
  );
}
