import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

/** CSV import flow (ticket T-071): tutorial+preview, mapping, progress. Native headers (H-013). */
export const unstable_settings = { anchor: 'index' };

export default function ImportLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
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
