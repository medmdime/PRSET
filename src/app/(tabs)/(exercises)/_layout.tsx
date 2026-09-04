import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * Exercises tab stack (H-013): native large title + the "create exercise"
 * plus as a header button. The screen itself attaches the native search bar
 * (`headerSearchBarOptions`) since the query state lives there.
 */
export default function ExercisesTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const onCreate = useCallback(() => router.push('/exercise/edit'), [router]);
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
        name="exercises"
        options={{
          title: t('exercises.title'),
          headerRight: () => <IconButton icon="plus" label={t('exercises.create')} size={36} onPress={onCreate} />,
        }}
      />
    </Stack>
  );
}
