import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/** Workout hub tab stack (H-013): native large title, pushes keep native headers. */
export default function WorkoutTabLayout() {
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
      <Stack.Screen name="workout" options={{ title: t('workout.hubTitle') }} />
    </Stack>
  );
}
