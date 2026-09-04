import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * Home tab stack (H-013, expo-router per-tab Stack): the tab root gets the
 * native large title (Cabinet Grotesk 34, board value) that collapses on
 * scroll; pushes keep native headers. Transparent blurred chrome, `t1` tint,
 * chevron-only back (`minimal` — `headerBackTitleVisible` does not exist in
 * the installed native-stack types, verified in `node_modules`).
 */
export default function HomeTabLayout() {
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
      <Stack.Screen name="index" options={{ title: t('tabs.home') }} />
    </Stack>
  );
}
