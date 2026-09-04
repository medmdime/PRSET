import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * Settings stack (H-013): native headers with large titles everywhere; the
 * native back chevron replaces the custom `Screen back` buttons (deep-link
 * edge: landing directly on a sub-screen shows no back affordance — TODO).
 */
export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        headerBlurEffect: scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight',
        headerTintColor: c.t1,
        headerBackButtonDisplayMode: 'minimal',
        headerLargeTitle: true,
        headerLargeTitleStyle: { fontFamily: fonts.display, fontSize: 34 },
        headerTitleStyle: { fontFamily: fonts.sansSemiBold, fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: t('settings.title') }} />
      <Stack.Screen name="backup" options={{ title: t('settings.pages.backup.title') }} />
      <Stack.Screen name="backup/restore" options={{ title: t('backup.restoreTitle') }} />
      <Stack.Screen name="units" options={{ title: t('settings.units') }} />
      <Stack.Screen name="workout" options={{ title: t('settings.workout') }} />
      <Stack.Screen name="appearance" options={{ title: t('settings.appearance') }} />
      <Stack.Screen name="notifications" options={{ title: t('settings.notifications') }} />
      <Stack.Screen name="integrations" options={{ title: t('settings.integrations') }} />
      <Stack.Screen name="data" options={{ title: t('settings.data') }} />
      <Stack.Screen name="about" options={{ title: t('settings.about') }} />
      <Stack.Screen name="faq" options={{ title: t('settings.pages.faq.title') }} />
      <Stack.Screen name="licenses" options={{ title: t('settings.pages.about.licenses') }} />
      <Stack.Screen name="sharing" options={{ title: t('settings.sharing') }} />
      <Stack.Screen name="support" options={{ title: t('settings.support') }} />
      <Stack.Screen name="danger" options={{ title: t('settings.danger') }} />
    </Stack>
  );
}
