import { Stack } from 'expo-router';
import React from 'react';

import { useTheme } from '@/theme/ThemeProvider';

/** Settings stack: no header, each screen renders `Screen title` + back button. */
export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}
