import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

// The logger stack always anchors on the active workout (G-063).
export const unstable_settings = { anchor: 'index' };

/**
 * Logger stack (H-013): the active workout keeps its custom full-screen app
 * bar (`LoggerHeader` — chrono, Terminer, menu cannot live in a native
 * header), celebration and reorder keep their custom chrome; summary and
 * share use the native header.
 */
export default function LoggerLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <>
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
        <Stack.Screen name="index" options={{ headerShown: false }} />
        {/* Titles live here; Save/close buttons are self-declared in the
            screens (they need local state) and merge with these options.
            Summary keeps the H-007 sheet modal presentation with the H-013
            native title. */}
        <Stack.Screen
          name="summary"
          options={{
            title: t('workout.summary.title'),
            presentation: 'modal',
            animation: 'slide_from_bottom',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen name="share" options={{ headerLargeTitle: false, title: t('workout.share.title') }} />
        <Stack.Screen name="celebration" options={{ headerShown: false }} />
        <Stack.Screen
          name="reorder"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            gestureEnabled: true,
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
      </Stack>
      <PortalHost name="logger" />
    </>
  );
}
