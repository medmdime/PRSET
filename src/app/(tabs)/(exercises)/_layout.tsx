import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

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
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="exercises"
        options={{
          title: t('exercises.title'),
          headerRight: () => <IconButton icon="plus" label={t('exercises.create')} size={36} variant="header" onPress={onCreate} />,
        }}
      />
    </Stack>
  );
}
