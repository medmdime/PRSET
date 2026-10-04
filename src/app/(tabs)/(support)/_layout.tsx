import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { useTheme } from '@/theme/ThemeProvider';

/** Soutenir tab stack: native large title, like the four other tabs. */
export default function SupportTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Screen name="support" options={{ title: t('tabs.support') }} />
    </Stack>
  );
}
