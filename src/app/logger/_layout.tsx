import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import React from 'react';

import { useTheme } from '@/theme/ThemeProvider';

// The logger stack always anchors on the active workout (G-063).
export const unstable_settings = { anchor: 'index' };

export default function LoggerLayout() {
  const { c } = useTheme();
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="reorder" options={{ presentation: 'modal' }} />
      </Stack>
      <PortalHost name="logger" />
    </>
  );
}
