import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * Routines tab stack (H-013): native large title + the "new routine" plus
 * as a header button. The "new folder" button stays in the content — it
 * opens a sheet owned by the screen and cannot live in the layout header.
 */
export default function RoutinesTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const onNew = useCallback(() => router.push('/routine/edit'), [router]);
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
      <Stack.Screen
        name="routines"
        options={{
          title: t('routines.title'),
          headerRight: () => <IconButton icon="plus" label={t('routines.new')} size={36} onPress={onNew} />,
        }}
      />
    </Stack>
  );
}
