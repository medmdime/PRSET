import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

/** Workout hub tab stack (H-013): native large title, pushes keep native headers. */
export default function WorkoutTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen name="workout" options={{ title: t('workout.hubTitle') }} />
    </Stack>
  );
}
