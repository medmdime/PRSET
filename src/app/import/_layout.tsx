import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/** CSV import flow (ticket T-071): tutorial+preview, mapping, progress. Native headers (H-013). */
export const unstable_settings = { anchor: 'index' };

export default function ImportLayout() {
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
      {/* H-013: the tutorial step-back (`goTutorialBack`) is wired via a
          custom `headerLeft` in `index.tsx` — the native back would pop the
          flow instead of stepping back. */}
      <Stack.Screen name="index" options={{ title: t('import.screenTitle') }} />
      <Stack.Screen name="mapping" options={{ title: t('import.mapping.title') }} />
      <Stack.Screen name="progress" options={{ title: t('import.screenTitle') }} />
    </Stack>
  );
}
