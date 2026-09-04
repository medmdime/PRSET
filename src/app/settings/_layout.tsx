import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { headerBlur } from '@/components/navigation/native-header';

/**
 * Settings stack (H-013): native headers with large titles everywhere; the
 * native back chevron replaces the custom `Screen back` buttons. The stack
 * root is pushed from the Profil tab by the parent stack, so it has no
 * previous route of its own: H-024 gives it an explicit chevron that pops
 * the parent (same pattern as import/index.tsx). Deep-link edge: landing
 * directly on a sub-screen still shows no back affordance — TODO.
 */
export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/(profile)/profile');
  }, [router]);
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        ...headerBlur(scheme),
        headerTintColor: c.t1,
        headerBackButtonDisplayMode: 'minimal',
        headerLargeTitle: true,
        headerLargeTitleStyle: { fontFamily: fonts.display, fontSize: 34 },
        headerTitleStyle: { fontFamily: fonts.sansSemiBold, fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.bg },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t('settings.title'),
          headerLeft: () => <IconButton icon="chevron-left" label={t('common.back')} size={36} onPress={goBack} />,
        }}
      />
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
